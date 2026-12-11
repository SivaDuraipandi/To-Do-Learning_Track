package com.learningplanner.controller;

import com.learningplanner.entity.Course;
import com.learningplanner.entity.LearningDay;
import com.learningplanner.entity.LeaveRecord;
import com.learningplanner.exception.ResourceNotFoundException;
import com.learningplanner.repository.CourseRepository;
import com.learningplanner.repository.LearningDayRepository;
import com.learningplanner.repository.LeaveRecordRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

/**
 * LeaveRecordController — REST endpoints for leaves and course schedule shifts.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Slf4j
public class LeaveRecordController {

    private final LeaveRecordRepository leaveRecordRepository;
    private final CourseRepository courseRepository;
    private final LearningDayRepository learningDayRepository;

    @GetMapping("/leaves")
    public ResponseEntity<List<LeaveRecord>> getAllLeaves() {
        return ResponseEntity.ok(leaveRecordRepository.findAll());
    }

    @GetMapping("/leaves/{id}")
    public ResponseEntity<LeaveRecord> getLeaveById(@PathVariable Long id) {
        LeaveRecord record = leaveRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("LeaveRecord", id));
        return ResponseEntity.ok(record);
    }

    @PutMapping("/leaves/{id}")
    @Transactional
    public ResponseEntity<LeaveRecord> updateLeave(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        LeaveRecord record = leaveRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("LeaveRecord", id));

        String startStr = body.get("startDate");
        String endStr = body.get("endDate");
        if (startStr == null || startStr.isBlank() || endStr == null || endStr.isBlank()) {
            throw new IllegalArgumentException("startDate and endDate are required");
        }

        LocalDate startDate = LocalDate.parse(startStr.trim());
        LocalDate endDate = LocalDate.parse(endStr.trim());
        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException("endDate cannot be before startDate");
        }

        record.setStartDate(startDate);
        record.setEndDate(endDate);
        String reason = body.get("reason");
        record.setReason(reason != null && !reason.isBlank() ? reason.trim() : "Study Leave");

        return ResponseEntity.ok(leaveRecordRepository.save(record));
    }

    @DeleteMapping("/leaves/{id}")
    public ResponseEntity<Map<String, String>> deleteLeave(@PathVariable Long id) {
        if (!leaveRecordRepository.existsById(id)) {
            throw new ResourceNotFoundException("LeaveRecord", id);
        }
        leaveRecordRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Leave record deleted successfully", "id", String.valueOf(id)));
    }

    @PostMapping("/courses/{courseId}/reschedule")
    @Transactional
    public ResponseEntity<Map<String, Object>> rescheduleCourse(
            @PathVariable Long courseId,
            @RequestBody Map<String, String> body) {

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course", courseId));

        String dateStr = body.get("startDate");
        if (dateStr == null || dateStr.isBlank()) {
            throw new IllegalArgumentException("startDate is required");
        }

        LocalDate newStart = LocalDate.parse(dateStr.trim());
        course.setStartDate(newStart);
        if (course.getDuration() != null && course.getDuration() > 0) {
            course.setEndDate(newStart.plusDays(course.getDuration() - 1L));
        }
        courseRepository.save(course);

        List<LearningDay> days = learningDayRepository.findByCourseIdOrderByDayNumberAsc(courseId);
        for (LearningDay d : days) {
            d.setPlannedDate(newStart.plusDays(d.getDayNumber() - 1L));
        }
        learningDayRepository.saveAll(days);

        log.info("Rescheduled course id={} to start {}", courseId, newStart);
        return ResponseEntity.ok(Map.of(
                "message", "Course successfully rescheduled",
                "courseId", courseId,
                "startDate", newStart.toString(),
                "endDate", course.getEndDate() != null ? course.getEndDate().toString() : ""
        ));
    }

    @PostMapping("/courses/reschedule-bulk")
    @Transactional
    public ResponseEntity<Map<String, Object>> rescheduleBulk(@RequestBody Map<String, Object> body) {
        Object rawItems = body.get("courses");
        if (rawItems instanceof List<?> items) {
            for (Object rawItem : items) {
                if (!(rawItem instanceof Map<?, ?> item)) {
                    continue;
                }
                Object rawCourseId = item.get("courseId");
                Object rawStartDate = item.get("startDate");
                if (rawCourseId == null || rawStartDate == null) {
                    continue;
                }
                Long courseId = Long.valueOf(rawCourseId.toString());
                LocalDate newStart = LocalDate.parse(rawStartDate.toString().trim());
                Course course = courseRepository.findById(courseId).orElse(null);
                if (course != null) {
                    course.setStartDate(newStart);
                    if (course.getDuration() != null && course.getDuration() > 0) {
                        course.setEndDate(newStart.plusDays(course.getDuration() - 1L));
                    }
                    courseRepository.save(course);

                    List<LearningDay> days = learningDayRepository.findByCourseIdOrderByDayNumberAsc(courseId);
                    for (LearningDay d : days) {
                        d.setPlannedDate(newStart.plusDays(d.getDayNumber() - 1L));
                    }
                    learningDayRepository.saveAll(days);
                }
            }
        }
        return ResponseEntity.ok(Map.of("message", "Bulk reschedule completed"));
    }

    @PostMapping("/courses/{courseId}/leave")
    @Transactional
    public ResponseEntity<LeaveRecord> applyCourseLeave(
            @PathVariable Long courseId,
            @RequestBody Map<String, String> body) {

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Course", courseId));

        LocalDate startDate = LocalDate.parse(body.get("startDate"));
        LocalDate endDate = LocalDate.parse(body.get("endDate"));
        String reason = body.getOrDefault("reason", "Study Leave");

        long leaveDays = ChronoUnit.DAYS.between(startDate, endDate) + 1;

        LeaveRecord record = LeaveRecord.builder()
                .courseId(courseId)
                .courseName(course.getName())
                .startDate(startDate)
                .endDate(endDate)
                .reason(reason)
                .build();
        LeaveRecord savedRecord = leaveRecordRepository.save(record);

        // Shift learning days on or after start date
        List<LearningDay> days = learningDayRepository.findByCourseIdOrderByDayNumberAsc(courseId);
        for (LearningDay d : days) {
            if (d.getPlannedDate() != null && !d.getPlannedDate().isBefore(startDate)) {
                d.setPlannedDate(d.getPlannedDate().plusDays(leaveDays));
            }
        }
        learningDayRepository.saveAll(days);

        if (course.getEndDate() != null) {
            course.setEndDate(course.getEndDate().plusDays(leaveDays));
            courseRepository.save(course);
        }

        log.info("Applied leave of {} days on course id={}", leaveDays, courseId);
        return ResponseEntity.ok(savedRecord);
    }

    @PostMapping("/courses/leave-all")
    @Transactional
    public ResponseEntity<LeaveRecord> applyAllCoursesLeave(@RequestBody Map<String, String> body) {
        LocalDate startDate = LocalDate.parse(body.get("startDate"));
        LocalDate endDate = LocalDate.parse(body.get("endDate"));
        String reason = body.getOrDefault("reason", "Global Leave");

        long leaveDays = ChronoUnit.DAYS.between(startDate, endDate) + 1;

        LeaveRecord record = LeaveRecord.builder()
                .courseId(null)
                .courseName("All Courses")
                .startDate(startDate)
                .endDate(endDate)
                .reason(reason)
                .build();
        LeaveRecord savedRecord = leaveRecordRepository.save(record);

        List<Course> courses = courseRepository.findAll();
        for (Course c : courses) {
            List<LearningDay> days = learningDayRepository.findByCourseIdOrderByDayNumberAsc(c.getId());
            for (LearningDay d : days) {
                if (d.getPlannedDate() != null && !d.getPlannedDate().isBefore(startDate)) {
                    d.setPlannedDate(d.getPlannedDate().plusDays(leaveDays));
                }
            }
            learningDayRepository.saveAll(days);
            if (c.getEndDate() != null) {
                c.setEndDate(c.getEndDate().plusDays(leaveDays));
                courseRepository.save(c);
            }
        }

        log.info("Applied global leave of {} days to all courses", leaveDays);
        return ResponseEntity.ok(savedRecord);
    }
}
