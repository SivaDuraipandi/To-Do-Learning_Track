package com.learningplanner.service;

import com.learningplanner.dto.ActivityItemResponse;
import com.learningplanner.dto.ActivitySummaryResponse;
import com.learningplanner.entity.*;
import com.learningplanner.repository.CourseRepository;
import com.learningplanner.repository.TaskAccountabilityRepository;
import com.learningplanner.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * ActivityService — retrieves and filters chronological learning activities from task completion and accountability records.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class ActivityService {

    private final TaskRepository taskRepository;
    private final TaskAccountabilityRepository taskAccountabilityRepository;
    private final CourseRepository courseRepository;

    /**
     * Get activities with optional filtering and sorting.
     */
    public ActivitySummaryResponse getActivities(
            String statusFilter,
            Long courseId,
            LocalDate fromDate,
            LocalDate toDate,
            String sortOrder) {

        List<ActivityItemResponse> allActivities = new ArrayList<>();

        // 1. Fetch completed tasks
        List<Task> completedTasks = taskRepository.findByStatus(TaskStatus.COMPLETED);
        for (Task t : completedTasks) {
            LearningDay day = t.getLearningDay();
            Course course = day != null ? day.getCourse() : null;

            LocalDateTime ts = t.getCompletedAt() != null ? t.getCompletedAt() : t.getUpdatedAt();
            LocalDate eventDate = t.getCompletedDate() != null ? t.getCompletedDate() : (ts != null ? ts.toLocalDate() : (day != null ? day.getPlannedDate() : LocalDate.now()));

            allActivities.add(ActivityItemResponse.builder()
                    .id(t.getId())
                    .taskId(t.getId())
                    .taskName(t.getTaskName())
                    .description(t.getDescription())
                    .dayNumber(day != null ? day.getDayNumber() : 1)
                    .plannedDate(day != null ? day.getPlannedDate() : null)
                    .courseId(course != null ? course.getId() : null)
                    .courseName(course != null ? course.getName() : "General")
                    .category(day != null && day.getCategory() != null ? day.getCategory() : "General")
                    .status(TaskStatus.COMPLETED)
                    .type("COMPLETED")
                    .eventTimestamp(ts)
                    .eventDate(eventDate)
                    .completedTime(t.getCompletedTime())
                    .estimatedDurationMinutes(t.getEstimatedDurationMinutes() != null ? t.getEstimatedDurationMinutes() : 30)
                    .build());
        }

        // 2. Fetch missed accountability records
        List<TaskAccountability> accountabilities = taskAccountabilityRepository.findAll();
        for (TaskAccountability acc : accountabilities) {
            Task t = acc.getTask();
            LearningDay day = t != null ? t.getLearningDay() : null;
            Course course = day != null ? day.getCourse() : null;

            LocalDateTime ts = acc.getRecordedAt() != null ? acc.getRecordedAt() : acc.getCreatedAt();
            LocalDate eventDate = ts != null ? ts.toLocalDate() : (day != null ? day.getPlannedDate() : LocalDate.now());

            allActivities.add(ActivityItemResponse.builder()
                    .id(acc.getId())
                    .taskId(t != null ? t.getId() : null)
                    .taskName(t != null ? t.getTaskName() : "Incomplete Task")
                    .description(t != null ? t.getDescription() : null)
                    .dayNumber(day != null ? day.getDayNumber() : 1)
                    .plannedDate(day != null ? day.getPlannedDate() : null)
                    .courseId(course != null ? course.getId() : null)
                    .courseName(course != null ? course.getName() : "General")
                    .category(day != null && day.getCategory() != null ? day.getCategory() : "General")
                    .status(TaskStatus.MISSED)
                    .type("MISSED")
                    .eventTimestamp(ts)
                    .eventDate(eventDate)
                    .estimatedDurationMinutes(t != null && t.getEstimatedDurationMinutes() != null ? t.getEstimatedDurationMinutes() : 30)
                    .missedReason(acc.getReason())
                    .missedNote(acc.getAdditionalNote())
                    .build());
        }

        // 3. Apply Filters
        List<ActivityItemResponse> filtered = allActivities.stream()
                .filter(a -> {
                    // Status filter
                    if (statusFilter != null && !statusFilter.isBlank() && !statusFilter.equalsIgnoreCase("ALL")) {
                        if (!a.getType().equalsIgnoreCase(statusFilter)) {
                            return false;
                        }
                    }
                    // Course filter
                    if (courseId != null) {
                        if (a.getCourseId() == null || !a.getCourseId().equals(courseId)) {
                            return false;
                        }
                    }
                    // Date range filter
                    if (fromDate != null && a.getEventDate() != null) {
                        if (a.getEventDate().isBefore(fromDate)) {
                            return false;
                        }
                    }
                    if (toDate != null && a.getEventDate() != null) {
                        if (a.getEventDate().isAfter(toDate)) {
                            return false;
                        }
                    }
                    return true;
                })
                .toList();

        // 4. Sort
        boolean isAsc = "asc".equalsIgnoreCase(sortOrder) || "oldest".equalsIgnoreCase(sortOrder);
        List<ActivityItemResponse> sorted = new ArrayList<>(filtered);
        sorted.sort((a, b) -> {
            if (a.getEventTimestamp() == null) return 1;
            if (b.getEventTimestamp() == null) return -1;
            return isAsc
                    ? a.getEventTimestamp().compareTo(b.getEventTimestamp())
                    : b.getEventTimestamp().compareTo(a.getEventTimestamp());
        });

        // 5. Aggregate Summary Counts
        int totalCompleted = (int) sorted.stream().filter(a -> "COMPLETED".equals(a.getType())).count();
        int totalMissed = (int) sorted.stream().filter(a -> "MISSED".equals(a.getType())).count();
        int totalMinutes = sorted.stream()
                .filter(a -> "COMPLETED".equals(a.getType()))
                .mapToInt(a -> a.getEstimatedDurationMinutes() != null ? a.getEstimatedDurationMinutes() : 0)
                .sum();

        return ActivitySummaryResponse.builder()
                .totalActivities(sorted.size())
                .totalCompleted(totalCompleted)
                .totalMissed(totalMissed)
                .totalMinutes(totalMinutes)
                .activities(sorted)
                .build();
    }

    /**
     * Get recent activities for dashboard widget.
     */
    public List<ActivityItemResponse> getRecentActivities(int limit) {
        ActivitySummaryResponse summary = getActivities("ALL", null, null, null, "desc");
        return summary.getActivities().stream()
                .limit(limit)
                .toList();
    }
}
