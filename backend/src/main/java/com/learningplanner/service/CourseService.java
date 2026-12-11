package com.learningplanner.service;

import com.learningplanner.dto.CourseProgressDetailResponse;
import com.learningplanner.dto.CourseRequest;
import com.learningplanner.dto.CourseResponse;
import com.learningplanner.dto.LearningDayResponse;
import com.learningplanner.entity.*;
import com.learningplanner.exception.ResourceNotFoundException;
import com.learningplanner.repository.CourseRepository;
import com.learningplanner.repository.LearningDayRepository;
import com.learningplanner.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * CourseService — all business logic for Course management & progress aggregation.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CourseService {

    private final CourseRepository courseRepository;
    private final LearningDayRepository learningDayRepository;
    private final TaskRepository taskRepository;

    // ── READ ─────────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<CourseResponse> getAllCourses(boolean includeArchived) {
        List<Course> courses = includeArchived
                ? courseRepository.findAllByOrderByCreatedAtDesc()
                : courseRepository.findByStatusNotOrderByCreatedAtDesc(CourseStatus.ARCHIVED);

        return courses.stream()
                .map(CourseResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public CourseResponse getCourseById(Long id) {
        Course course = findCourseOrThrow(id);
        return CourseResponse.from(course);
    }

    // ── AGGREGATE COURSE PROGRESS DETAIL (Phase 5) ───────────────────────────

    @Transactional(readOnly = true)
    public CourseProgressDetailResponse getCourseProgressDetail(Long courseId) {
        Course course = findCourseOrThrow(courseId);
        LocalDate today = LocalDate.now();

        List<LearningDay> days = learningDayRepository.findByCourseIdOrderByDayNumberAsc(courseId);
        List<LearningDayResponse> dayResponses = days.stream()
                .map(d -> LearningDayResponse.from(d, today))
                .toList();

        // 1. Day stats
        int totalDays = days.size() > 0 ? days.size() : (course.getDuration() != null ? course.getDuration() : 30);
        int completedDays = 0;
        int missedDays = 0;
        Integer currentDayNumber = null;

        for (LearningDay d : days) {
            DayStatus eff = d.getStatus();
            if (eff == DayStatus.COMPLETED) {
                completedDays++;
            } else if (d.getPlannedDate().isEqual(today)) {
                currentDayNumber = d.getDayNumber();
            } else if (d.getPlannedDate().isBefore(today)) {
                missedDays++;
            }
        }

        if (currentDayNumber == null && course.getStartDate() != null) {
            long daysSinceStart = ChronoUnit.DAYS.between(course.getStartDate(), today) + 1;
            if (daysSinceStart >= 1 && daysSinceStart <= totalDays) {
                currentDayNumber = (int) daysSinceStart;
            }
        }

        int remainingDays = Math.max(0, totalDays - completedDays);

        // 2. Task stats
        List<Task> allTasks = taskRepository.findByLearningDay_Course_Id(courseId);
        int totalTasks = allTasks.size();
        int completedTasks = 0;
        int pendingTasks = 0;
        int missedTasks = 0;
        int totalMinutesPlanned = 0;
        int totalMinutesCompleted = 0;

        // 3. Category grouping
        Map<String, int[]> categoryStats = new HashMap<>(); // [totalTasks, completedTasks, totalMinutes, totalDays, completedDays]
        Set<String> categoriesSeen = new LinkedHashSet<>();

        for (LearningDay d : days) {
            String cat = d.getCategory() != null && !d.getCategory().isBlank() ? d.getCategory().trim() : "General";
            categoriesSeen.add(cat);
            int[] stats = categoryStats.computeIfAbsent(cat, k -> new int[5]);
            stats[3]++; // totalDays
            if (d.getStatus() == DayStatus.COMPLETED) {
                stats[4]++; // completedDays
            }
        }

        List<CourseProgressDetailResponse.CourseActivityEventDto> activityFeed = new ArrayList<>();

        for (Task t : allTasks) {
            String cat = t.getLearningDay() != null && t.getLearningDay().getCategory() != null
                    ? t.getLearningDay().getCategory() : "General";
            int dur = t.getEstimatedDurationMinutes() != null ? t.getEstimatedDurationMinutes() : 30;
            totalMinutesPlanned += dur;

            int[] stats = categoryStats.computeIfAbsent(cat, k -> new int[5]);
            stats[0]++; // totalTasks
            stats[2] += dur; // totalMinutes

            if (t.getStatus() == TaskStatus.COMPLETED) {
                completedTasks++;
                totalMinutesCompleted += dur;
                stats[1]++; // completedTasks

                if (t.getCompletedAt() != null) {
                    activityFeed.add(CourseProgressDetailResponse.CourseActivityEventDto.builder()
                            .id(t.getId())
                            .taskId(t.getId())
                            .taskName(t.getTaskName())
                            .dayNumber(t.getLearningDay() != null ? t.getLearningDay().getDayNumber() : 1)
                            .category(cat)
                            .type("COMPLETED")
                            .timestamp(t.getCompletedAt())
                            .date(t.getCompletedDate())
                            .time(t.getCompletedTime())
                            .build());
                }
            } else if (t.getStatus() == TaskStatus.MISSED) {
                missedTasks++;
                if (t.getAccountabilityRecords() != null && !t.getAccountabilityRecords().isEmpty()) {
                    TaskAccountability acc = t.getAccountabilityRecords().get(0);
                    activityFeed.add(CourseProgressDetailResponse.CourseActivityEventDto.builder()
                            .id(acc.getId())
                            .taskId(t.getId())
                            .taskName(t.getTaskName())
                            .dayNumber(t.getLearningDay() != null ? t.getLearningDay().getDayNumber() : 1)
                            .category(cat)
                            .type("MISSED")
                            .timestamp(acc.getRecordedAt())
                            .date(acc.getRecordedAt().toLocalDate())
                            .time(acc.getRecordedAt().toLocalTime())
                            .reason(acc.getReason())
                            .note(acc.getAdditionalNote())
                            .build());
                }
            } else {
                pendingTasks++;
            }
        }

        // Sort activity feed by timestamp descending
        activityFeed.sort((a, b) -> {
            if (a.getTimestamp() == null) return 1;
            if (b.getTimestamp() == null) return -1;
            return b.getTimestamp().compareTo(a.getTimestamp());
        });

        // Compute category progress DTOs
        List<CourseProgressDetailResponse.CategoryProgressDto> categoryProgressList = new ArrayList<>();
        for (String cat : categoriesSeen) {
            int[] st = categoryStats.get(cat);
            int catTotal = st[0];
            int catDone = st[1];
            int catProg = catTotal > 0 ? (int) Math.round(((double) catDone / catTotal) * 100.0)
                    : (st[3] > 0 ? (int) Math.round(((double) st[4] / st[3]) * 100.0) : 0);

            categoryProgressList.add(CourseProgressDetailResponse.CategoryProgressDto.builder()
                    .category(cat)
                    .totalTasks(catTotal)
                    .completedTasks(catDone)
                    .progressPercentage(catProg)
                    .totalMinutes(st[2])
                    .totalDays(st[3])
                    .build());
        }

        // Overall progress percentage
        int overallProgress = 0;
        if (totalTasks > 0) {
            overallProgress = (int) Math.round(((double) completedTasks / totalTasks) * 100.0);
        } else if (days.size() > 0) {
            overallProgress = (int) Math.round(((double) completedDays / days.size()) * 100.0);
        }

        boolean isCourseCompleted = (totalTasks > 0 && completedTasks == totalTasks)
                || (days.size() > 0 && completedDays == days.size() && totalTasks == 0);

        return CourseProgressDetailResponse.builder()
                .course(CourseResponse.from(course))
                .overallProgress(overallProgress)
                .totalDays(totalDays)
                .completedDays(completedDays)
                .remainingDays(remainingDays)
                .missedDays(missedDays)
                .currentDayNumber(currentDayNumber)
                .totalTasks(totalTasks)
                .completedTasks(completedTasks)
                .pendingTasks(pendingTasks)
                .missedTasks(missedTasks)
                .totalMinutesPlanned(totalMinutesPlanned)
                .totalMinutesCompleted(totalMinutesCompleted)
                .isCourseCompleted(isCourseCompleted)
                .categoryProgress(categoryProgressList)
                .activityFeed(activityFeed)
                .days(dayResponses)
                .build();
    }

    // ── CREATE ────────────────────────────────────────────────────────────────

    public CourseResponse createCourse(CourseRequest request) {
        log.info("Creating course: {}", request.getName());
        LocalDate endDate = resolveEndDate(request);

        Course course = Course.builder()
                .name(request.getName().trim())
                .description(trimToNull(request.getDescription()))
                .youtubeUrl(trimToNull(request.getYoutubeUrl()))
                .chatgptUrl(trimToNull(request.getChatgptUrl()))
                .resourceUrl(trimToNull(request.getResourceUrl()))
                .duration(request.getDuration())
                .startDate(request.getStartDate())
                .endDate(endDate)
                .status(request.getStatus() != null ? request.getStatus() : CourseStatus.ACTIVE)
                .progress(0)
                .completedDays(0)
                .build();

        Course saved = courseRepository.save(course);
        log.info("Course created with id={}", saved.getId());
        return CourseResponse.from(saved);
    }

    // ── UPDATE ────────────────────────────────────────────────────────────────

    public CourseResponse updateCourse(Long id, CourseRequest request) {
        log.info("Updating course id={}", id);
        Course course = findCourseOrThrow(id);

        LocalDate endDate = resolveEndDate(request);

        course.setName(request.getName().trim());
        course.setDescription(trimToNull(request.getDescription()));
        course.setYoutubeUrl(trimToNull(request.getYoutubeUrl()));
        course.setChatgptUrl(trimToNull(request.getChatgptUrl()));
        course.setResourceUrl(trimToNull(request.getResourceUrl()));
        course.setDuration(request.getDuration());
        course.setStartDate(request.getStartDate());
        course.setEndDate(endDate);
        if (request.getStatus() != null) {
            course.setStatus(request.getStatus());
        }

        Course saved = courseRepository.save(course);
        log.info("Course id={} updated successfully", id);
        return CourseResponse.from(saved);
    }

    // ── ARCHIVE & DELETE ─────────────────────────────────────────────────────

    public CourseResponse archiveCourse(Long id) {
        log.info("Archiving course id={}", id);
        Course course = findCourseOrThrow(id);
        course.setStatus(CourseStatus.ARCHIVED);
        return CourseResponse.from(courseRepository.save(course));
    }

    public CourseResponse unarchiveCourse(Long id) {
        log.info("Unarchiving course id={}", id);
        Course course = findCourseOrThrow(id);
        course.setStatus(CourseStatus.ACTIVE);
        return CourseResponse.from(courseRepository.save(course));
    }

    public void deleteCourse(Long id) {
        log.info("Permanently deleting course id={}", id);
        if (!courseRepository.existsById(id)) {
            throw new ResourceNotFoundException("Course", id);
        }
        courseRepository.deleteById(id);
    }

    private Course findCourseOrThrow(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Course", id));
    }

    private LocalDate resolveEndDate(CourseRequest request) {
        if (request.getEndDate() != null) {
            return request.getEndDate();
        }
        return request.getStartDate().plusDays(request.getDuration() - 1L);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}