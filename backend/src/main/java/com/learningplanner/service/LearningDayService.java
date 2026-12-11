package com.learningplanner.service;

import com.learningplanner.dto.*;
import com.learningplanner.entity.Course;
import com.learningplanner.entity.DayStatus;
import com.learningplanner.entity.LearningDay;
import com.learningplanner.entity.Task;
import com.learningplanner.entity.TaskStatus;
import com.learningplanner.exception.ResourceNotFoundException;
import com.learningplanner.repository.CourseRepository;
import com.learningplanner.repository.LearningDayRepository;
import com.learningplanner.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class LearningDayService {

    private final CourseRepository courseRepository;
    private final LearningDayRepository learningDayRepository;
    private final TaskRepository taskRepository;

    // ── GET ALL DAYS FOR COURSE ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<LearningDayResponse> getDaysForCourse(Long courseId) {
        verifyCourseExists(courseId);
        LocalDate today = LocalDate.now();
        List<LearningDay> days = learningDayRepository.findByCourseIdOrderByDayNumberAsc(courseId);
        return days.stream()
                .map(d -> LearningDayResponse.from(d, today))
                .toList();
    }

    // ── GET SINGLE DAY ───────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public LearningDayResponse getDayById(Long courseId, Long dayId) {
        verifyCourseExists(courseId);
        LearningDay day = learningDayRepository.findByCourseIdAndId(courseId, dayId)
                .orElseThrow(() -> new ResourceNotFoundException("LearningDay not found with id: " + dayId));
        return LearningDayResponse.from(day, LocalDate.now());
    }

    // ── CREATE SINGLE DAY ────────────────────────────────────────────────────

    public LearningDayResponse createDay(Long courseId, LearningDayRequest request) {
        Course course = findCourseOrThrow(courseId);

        // Check for duplicate day number
        learningDayRepository.findByCourseIdAndDayNumber(courseId, request.getDayNumber())
                .ifPresent(existing -> {
                    throw new IllegalArgumentException("Day " + request.getDayNumber() + " already exists for this course.");
                });

        LearningDay day = LearningDay.builder()
                .course(course)
                .dayNumber(request.getDayNumber())
                .plannedDate(request.getPlannedDate())
                .category(request.getCategory() != null && !request.getCategory().isBlank() ? request.getCategory().trim() : "General")
                .topic(request.getTopic().trim())
                .description(request.getDescription() != null ? request.getDescription().trim() : null)
                .shortNotes(request.getShortNotes() != null && !request.getShortNotes().isBlank() ? request.getShortNotes().trim() : null)
                .estimatedTimeMinutes(request.getEstimatedTimeMinutes() != null ? request.getEstimatedTimeMinutes() : 60)
                .status(request.getStatus() != null ? request.getStatus() : DayStatus.UPCOMING)
                .build();

        LearningDay saved = learningDayRepository.save(day);
        log.info("Created learning day {} for course id={}", saved.getDayNumber(), courseId);
        return LearningDayResponse.from(saved, LocalDate.now());
    }

    // ── UPDATE DAY ───────────────────────────────────────────────────────────

    public LearningDayResponse updateDay(Long courseId, Long dayId, LearningDayRequest request) {
        verifyCourseExists(courseId);
        LearningDay day = learningDayRepository.findByCourseIdAndId(courseId, dayId)
                .orElseThrow(() -> new ResourceNotFoundException("LearningDay not found with id: " + dayId));

        // If day number is changing, verify no collision
        if (!day.getDayNumber().equals(request.getDayNumber())) {
            learningDayRepository.findByCourseIdAndDayNumber(courseId, request.getDayNumber())
                    .ifPresent(existing -> {
                        throw new IllegalArgumentException("Day " + request.getDayNumber() + " already exists in this course.");
                    });
            day.setDayNumber(request.getDayNumber());
        }

        day.setPlannedDate(request.getPlannedDate());
        day.setCategory(request.getCategory() != null && !request.getCategory().isBlank() ? request.getCategory().trim() : "General");
        day.setTopic(request.getTopic().trim());
        day.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        day.setShortNotes(request.getShortNotes() != null && !request.getShortNotes().isBlank() ? request.getShortNotes().trim() : null);
        if (request.getEstimatedTimeMinutes() != null) {
            day.setEstimatedTimeMinutes(request.getEstimatedTimeMinutes());
        }
        if (request.getStatus() != null) {
            day.setStatus(request.getStatus());
        }

        LearningDay saved = learningDayRepository.save(day);
        log.info("Updated learning day id={} (Day {}) for course id={}", dayId, saved.getDayNumber(), courseId);
        return LearningDayResponse.from(saved, LocalDate.now());
    }

    // ── DELETE DAY ───────────────────────────────────────────────────────────

    public void deleteDay(Long courseId, Long dayId) {
        Course course = findCourseOrThrow(courseId);
        LearningDay day = learningDayRepository.findByCourseIdAndId(courseId, dayId)
                .orElseThrow(() -> new ResourceNotFoundException("LearningDay not found with id: " + dayId));
        learningDayRepository.delete(day);
        learningDayRepository.flush();
        recalculateCourseProgress(course);
        log.info("Deleted learning day id={} for course id={}", dayId, courseId);
    }

    // ── BULK AUTO-GENERATE DAY PLAN ──────────────────────────────────────────

    public List<LearningDayResponse> generateDayPlan(Long courseId, GeneratePlanRequest request) {
        Course course = findCourseOrThrow(courseId);

        int totalDays = (request != null && request.getTotalDays() != null && request.getTotalDays() > 0)
                ? request.getTotalDays()
                : (course.getDuration() != null && course.getDuration() > 0 ? course.getDuration() : 30);

        LocalDate startDate = (request != null && request.getStartDate() != null)
                ? request.getStartDate()
                : (course.getStartDate() != null ? course.getStartDate() : LocalDate.now());

        int defaultTime = (request != null && request.getDefaultEstimatedTime() != null)
                ? request.getDefaultEstimatedTime()
                : 60;

        String category = (request != null && request.getDefaultCategory() != null && !request.getDefaultCategory().isBlank())
                ? request.getDefaultCategory().trim()
                : resolveDefaultCategory(course.getName());

        String topicPrefix = (request != null && request.getTopicPrefix() != null && !request.getTopicPrefix().isBlank())
                ? request.getTopicPrefix().trim()
                : null;

        boolean overwrite = request == null || request.isOverwriteExisting();
        if (overwrite) {
            deleteExistingDaysForCourse(courseId);
            log.info("Cleared existing days for course id={} prior to regeneration", courseId);
        }

        List<LearningDay> generatedDays = new ArrayList<>(totalDays);
        LocalDate today = LocalDate.now();

        for (int i = 1; i <= totalDays; i++) {
            LocalDate plannedDate = startDate.plusDays(i - 1L);
            String topic = topicPrefix != null
                    ? topicPrefix + " " + i
                    : course.getName() + " — Day " + i;

            LearningDay day = LearningDay.builder()
                    .course(course)
                    .dayNumber(i)
                    .plannedDate(plannedDate)
                    .category(category)
                    .topic(topic)
                    .description("Day " + i + " study plan for " + course.getName() + ".")
                    .estimatedTimeMinutes(defaultTime)
                    .status(DayStatus.UPCOMING)
                    .build();

            generatedDays.add(day);
        }

        List<LearningDay> saved = learningDayRepository.saveAll(generatedDays);
        recalculateCourseProgress(course);
        log.info("Successfully generated {} learning days for course id={}", saved.size(), courseId);

        return saved.stream()
                .map(d -> LearningDayResponse.from(d, today))
                .toList();
    }

    // ── CSV / EXCEL IMPORT ───────────────────────────────────────────────────

    public BulkImportResult importPlanFromFile(Long courseId, MultipartFile file, boolean overwriteExisting) {
        Course course = findCourseOrThrow(courseId);

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Upload file is empty. Please select a valid CSV or Excel file.");
        }

        String filename = file.getOriginalFilename();
        String lowerFilename = filename != null ? filename.toLowerCase() : "";

        List<LearningDay> parsedDays = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        try (InputStream is = file.getInputStream()) {
            if (lowerFilename.endsWith(".csv") || lowerFilename.endsWith(".txt")) {
                parsedDays = parseCsv(is, course, errors, warnings);
            } else if (lowerFilename.endsWith(".xlsx") || lowerFilename.endsWith(".xls")) {
                parsedDays = parseExcel(is, course, errors, warnings);
            } else {
                throw new IllegalArgumentException("Unsupported file type. Please upload a .csv, .xlsx, or .xls file.");
            }
        } catch (Exception e) {
            log.error("Failed to parse import file: {}", e.getMessage(), e);
            throw new IllegalArgumentException("Error processing file: " + e.getMessage());
        }

        if (parsedDays.isEmpty()) {
            return BulkImportResult.builder()
                    .totalRowsProcessed(0)
                    .importedCount(0)
                    .skippedCount(0)
                    .errors(errors.isEmpty() ? List.of("No valid learning days found in file.") : errors)
                    .warnings(warnings)
                    .days(Collections.emptyList())
                    .build();
        }

        if (overwriteExisting) {
            deleteExistingDaysForCourse(courseId);
        }

        // Deduplicate or resolve day numbers against any existing records
        Set<Integer> seenDays = new HashSet<>();
        List<LearningDay> daysToSave = new ArrayList<>();

        for (LearningDay d : parsedDays) {
            if (!seenDays.add(d.getDayNumber())) {
                warnings.add("Skipped duplicate Day " + d.getDayNumber() + " in uploaded file.");
                continue;
            }
            if (!overwriteExisting) {
                if (learningDayRepository.findByCourseIdAndDayNumber(courseId, d.getDayNumber()).isPresent()) {
                    warnings.add("Day " + d.getDayNumber() + " already exists in course. Skipped.");
                    continue;
                }
            }
            daysToSave.add(d);
        }

        List<LearningDay> saved = learningDayRepository.saveAll(daysToSave);
        recalculateCourseProgress(course);
        LocalDate today = LocalDate.now();

        log.info("Imported {} learning days for course id={}", saved.size(), courseId);

        return BulkImportResult.builder()
                .totalRowsProcessed(parsedDays.size())
                .importedCount(saved.size())
                .skippedCount(parsedDays.size() - saved.size())
                .warnings(warnings)
                .errors(errors)
                .days(saved.stream().map(d -> LearningDayResponse.from(d, today)).toList())
                .build();
    }

    // ── ROBUST NATIVE CSV PARSER ─────────────────────────────────────────────

    private List<LearningDay> parseCsv(InputStream is, Course course, List<String> errors, List<String> warnings) throws Exception {
        List<LearningDay> list = new ArrayList<>();
        BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8));

        String headerLine = reader.readLine();
        if (headerLine == null) {
            return list;
        }

        // Remove UTF-8 BOM if present
        if (headerLine.startsWith("\uFEFF")) {
            headerLine = headerLine.substring(1);
        }

        List<String> headers = parseCsvLine(headerLine);
        Map<String, Integer> headerMap = new HashMap<>();
        for (int i = 0; i < headers.size(); i++) {
            String cleanHeader = headers.get(i).trim().toLowerCase();
            if (!cleanHeader.isBlank()) {
                headerMap.put(cleanHeader, i);
            }
        }

        String line;
        int rowNum = 1;
        while ((line = reader.readLine()) != null) {
            rowNum++;
            if (line.trim().isBlank()) continue;

            List<String> row = parseCsvLine(line);
            Map<String, String> rowMap = new HashMap<>();
            for (Map.Entry<String, Integer> entry : headerMap.entrySet()) {
                int colIdx = entry.getValue();
                String val = colIdx < row.size() ? row.get(colIdx).trim() : "";
                rowMap.put(entry.getKey(), val);
            }

            try {
                LearningDay day = parseRecordToLearningDay(rowMap, rowNum, course);
                if (day != null) {
                    list.add(day);
                }
            } catch (Exception e) {
                errors.add("Row " + rowNum + ": " + e.getMessage());
            }
        }

        return list;
    }

    private List<String> parseCsvLine(String line) {
        List<String> tokens = new ArrayList<>();
        StringBuilder sb = new StringBuilder();
        boolean inQuotes = false;

        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '\"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '\"') {
                    sb.append('\"');
                    i++; // skip escaped quote
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (c == ',' && !inQuotes) {
                tokens.add(sb.toString());
                sb.setLength(0);
            } else {
                sb.append(c);
            }
        }
        tokens.add(sb.toString());
        return tokens;
    }

    // ── EXCEL PARSER ─────────────────────────────────────────────────────────

    private List<LearningDay> parseExcel(InputStream is, Course course, List<String> errors, List<String> warnings) throws Exception {
        List<LearningDay> list = new ArrayList<>();
        try (Workbook workbook = WorkbookFactory.create(is)) {
            Sheet sheet = workbook.getSheetAt(0);

            if (sheet.getPhysicalNumberOfRows() < 2) {
                return list;
            }

            Row headerRow = sheet.getRow(0);
            if (headerRow == null) {
                throw new IllegalArgumentException("Excel sheet has no header row.");
            }

            Map<String, Integer> headerMap = new HashMap<>();
            for (int c = 0; c < headerRow.getLastCellNum(); c++) {
                Cell cell = headerRow.getCell(c);
                if (cell != null) {
                    String val = getCellValueAsString(cell).trim().toLowerCase();
                    if (!val.isBlank()) {
                        headerMap.put(val, c);
                    }
                }
            }

            DataFormatter formatter = new DataFormatter();
            for (int r = 1; r <= sheet.getLastRowNum(); r++) {
                Row row = sheet.getRow(r);
                if (row == null) continue;

                Map<String, String> rowMap = new HashMap<>();
                for (Map.Entry<String, Integer> entry : headerMap.entrySet()) {
                    Cell cell = row.getCell(entry.getValue());
                    String cellVal = cell != null ? formatter.formatCellValue(cell).trim() : "";
                    rowMap.put(entry.getKey(), cellVal);
                }

                boolean hasData = rowMap.values().stream().anyMatch(v -> !v.isBlank());
                if (!hasData) continue;

                try {
                    LearningDay day = parseRecordToLearningDay(rowMap, r + 1, course);
                    if (day != null) {
                        list.add(day);
                    }
                } catch (Exception e) {
                    errors.add("Row " + (r + 1) + ": " + e.getMessage());
                }
            }
        }
        return list;
    }

    // ── RECORD EXTRACTOR ─────────────────────────────────────────────────────

    private LearningDay parseRecordToLearningDay(Map<String, String> map, int rowNum, Course course) {
        String dayStr = getFirstMatch(map, "day", "daynumber", "day_number", "day no", "day #");
        if (dayStr == null || dayStr.isBlank()) {
            throw new IllegalArgumentException("Missing 'Day' column value.");
        }

        int dayNumber;
        try {
            String cleaned = dayStr.replaceAll("[^0-9]", "");
            dayNumber = Integer.parseInt(cleaned);
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid day number: '" + dayStr + "'");
        }

        if (dayNumber < 1) {
            throw new IllegalArgumentException("Day number must be >= 1.");
        }

        String topic = getFirstMatch(map, "topic", "topic title", "title", "subject", "lesson");
        if (topic == null || topic.isBlank()) {
            throw new IllegalArgumentException("Missing 'Topic' column value.");
        }

        String category = getFirstMatch(map, "category", "type", "tag", "subject area");
        if (category == null || category.isBlank()) {
            category = resolveDefaultCategory(course.getName());
        }

        String description = getFirstMatch(map, "description", "details", "notes", "summary");

        String timeStr = getFirstMatch(map, "estimatedtime", "estimated_time", "estimated time", "duration", "time", "minutes", "min");
        int estMinutes = 60;
        if (timeStr != null && !timeStr.isBlank()) {
            try {
                String cleaned = timeStr.replaceAll("[^0-9]", "");
                if (!cleaned.isBlank()) {
                    estMinutes = Integer.parseInt(cleaned);
                }
            } catch (Exception ignored) {}
        }

        LocalDate plannedDate;
        String dateStr = getFirstMatch(map, "date", "planneddate", "planned_date", "scheduled date");
        if (dateStr != null && !dateStr.isBlank()) {
            try {
                plannedDate = LocalDate.parse(dateStr.trim());
            } catch (Exception e) {
                plannedDate = course.getStartDate().plusDays(dayNumber - 1L);
            }
        } else {
            plannedDate = course.getStartDate().plusDays(dayNumber - 1L);
        }

        return LearningDay.builder()
                .course(course)
                .dayNumber(dayNumber)
                .plannedDate(plannedDate)
                .category(category)
                .topic(topic)
                .description(description)
                .estimatedTimeMinutes(estMinutes)
                .status(DayStatus.UPCOMING)
                .build();
    }

    private String getFirstMatch(Map<String, String> map, String... keys) {
        for (String k : keys) {
            for (Map.Entry<String, String> entry : map.entrySet()) {
                if (entry.getKey().equalsIgnoreCase(k) || entry.getKey().replaceAll("[ _-]", "").equalsIgnoreCase(k.replaceAll("[ _-]", ""))) {
                    return entry.getValue();
                }
            }
        }
        return null;
    }

    private String getCellValueAsString(Cell cell) {
        if (cell == null) return "";
        switch (cell.getCellType()) {
            case STRING: return cell.getStringCellValue();
            case NUMERIC:
                if (DateUtil.isCellDateFormatted(cell)) {
                    return cell.getLocalDateTimeCellValue().toLocalDate().toString();
                }
                double num = cell.getNumericCellValue();
                if (num == Math.floor(num)) {
                    return String.valueOf((long) num);
                }
                return String.valueOf(num);
            case BOOLEAN: return String.valueOf(cell.getBooleanCellValue());
            case FORMULA:
                try { return cell.getStringCellValue(); } catch (Exception e) { return String.valueOf(cell.getNumericCellValue()); }
            default: return "";
        }
    }

    private String resolveDefaultCategory(String courseName) {
        if (courseName == null) return "General";
        String lower = courseName.toLowerCase();
        if (lower.contains("python") || lower.contains("java") || lower.contains("code") || lower.contains("c++") || lower.contains("programming")) {
            return "Coding";
        }
        if (lower.contains("sql") || lower.contains("db") || lower.contains("database")) {
            return "SQL";
        }
        if (lower.contains("aptitude") || lower.contains("reasoning") || lower.contains("math")) {
            return "Aptitude";
        }
        if (lower.contains("comm") || lower.contains("english") || lower.contains("verbal")) {
            return "Communication";
        }
        return "General";
    }

    public LearningDayResponse completeDay(Long courseId, Long dayId) {
        verifyCourseExists(courseId);
        LearningDay day = learningDayRepository.findByCourseIdAndId(courseId, dayId)
                .orElseThrow(() -> new ResourceNotFoundException("LearningDay not found with id: " + dayId));

        LocalDate today = LocalDate.now();
        if (day.getPlannedDate() != null && day.getPlannedDate().isAfter(today)) {
            throw new IllegalArgumentException(
                "This learning day is scheduled for " + day.getPlannedDate() + ". You cannot complete it before its scheduled date."
            );
        }

        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        day.setStatus(DayStatus.COMPLETED);
        day.setProgressPercentage(100);

        if (day.getTasks() != null) {
            for (Task t : day.getTasks()) {
                t.setStatus(TaskStatus.COMPLETED);
                t.setCompletedAt(now);
                t.setCompletedDate(now.toLocalDate());
                t.setCompletedTime(now.toLocalTime());
                if (day.getPlannedDate() != null && day.getPlannedDate().isBefore(today)) {
                    t.setCompletedLate(true);
                } else {
                    t.setCompletedLate(false);
                }
            }
        }

        LearningDay saved = learningDayRepository.saveAndFlush(day);
        if (saved.getCourse() != null) {
            recalculateCourseProgress(saved.getCourse());
        }
        log.info("Marked learning day id={} (Day {}) as COMPLETED", dayId, saved.getDayNumber());
        return LearningDayResponse.from(saved, LocalDate.now());
    }

    private void recalculateCourseProgress(Course course) {
        if (course == null) return;
        long courseTotalTasks = taskRepository.countByLearningDay_Course_Id(course.getId());
        long courseCompletedTasks = taskRepository.countByLearningDay_Course_IdAndStatus(course.getId(), TaskStatus.COMPLETED);

        int courseProgress = courseTotalTasks > 0
                ? (int) Math.round(((double) courseCompletedTasks / courseTotalTasks) * 100)
                : 0;

        long completedDays = learningDayRepository.findByCourseIdOrderByDayNumberAsc(course.getId()).stream()
                .filter(d -> d.getStatus() == DayStatus.COMPLETED)
                .count();

        course.setProgress(courseProgress);
        course.setCompletedDays((int) completedDays);
        courseRepository.save(course);
    }

    private void deleteExistingDaysForCourse(Long courseId) {
        List<LearningDay> existing = learningDayRepository.findByCourseIdOrderByDayNumberAsc(courseId);
        if (!existing.isEmpty()) {
            learningDayRepository.deleteAll(existing);
            learningDayRepository.flush();
        }
    }

    private void verifyCourseExists(Long courseId) {
        if (!courseRepository.existsById(courseId)) {
            throw new ResourceNotFoundException("Course not found with id: " + courseId);
        }
    }

    private Course findCourseOrThrow(Long courseId) {
        return courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course not found with id: " + courseId));
    }
}
