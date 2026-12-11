package com.learningplanner.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.learningplanner.entity.DayStatus;
import com.learningplanner.entity.LearningDay;
import com.learningplanner.entity.TaskStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * LearningDayResponse — outbound DTO for a learning day including its tasks and completion progress.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LearningDayResponse {

    private Long id;
    private Long courseId;
    private String courseName;
    private Integer dayNumber;
    private LocalDate plannedDate;
    private String category;
    private String topic;
    private String description;
    private String shortNotes;
    private Integer estimatedTimeMinutes;
    private DayStatus status;
    private DayStatus computedStatus;
    private Integer progressPercentage;
    private boolean completedLate;

    private int totalTasks;
    private int completedTasks;

    @Builder.Default
    private List<TaskResponse> tasks = new ArrayList<>();

    @JsonProperty("isToday")
    private boolean isToday;
    @JsonProperty("isPast")
    private boolean isPast;
    @JsonProperty("isFuture")
    private boolean isFuture;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static LearningDayResponse from(LearningDay day, LocalDate today) {
        if (today == null) {
            today = LocalDate.now();
        }

        LocalDate planned = day.getPlannedDate();
        boolean isDayToday = planned.isEqual(today);
        boolean isDayPast = planned.isBefore(today);
        boolean isDayFuture = planned.isAfter(today);

        List<TaskResponse> taskResponses = new ArrayList<>();
        int total = 0;
        int completed = 0;

        if (day.getTasks() != null) {
            taskResponses = day.getTasks().stream()
                    .map(TaskResponse::from)
                    .toList();
            total = taskResponses.size();
            completed = (int) taskResponses.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        }

        // Calculate progress percentage
        int progress = 0;
        if (total > 0) {
            progress = (int) Math.round(((double) completed / total) * 100.0);
        } else if (day.getStatus() == DayStatus.COMPLETED) {
            progress = 100;
        }

        // Date-driven status computation for Phase 4
        DayStatus effectiveStatus = day.getStatus();
        if (effectiveStatus != DayStatus.COMPLETED) {
            if (total > 0 && completed == total) {
                effectiveStatus = DayStatus.COMPLETED;
            } else if (total > 0 && completed > 0) {
                effectiveStatus = DayStatus.IN_PROGRESS;
            } else if (isDayToday) {
                effectiveStatus = DayStatus.TODAY;
            } else if (isDayPast) {
                effectiveStatus = DayStatus.MISSED;
            } else {
                effectiveStatus = DayStatus.UPCOMING;
            }
        }

        boolean isCompletedLate = taskResponses.stream().anyMatch(TaskResponse::isCompletedLate);

        return LearningDayResponse.builder()
                .id(day.getId())
                .courseId(day.getCourse() != null ? day.getCourse().getId() : null)
                .courseName(day.getCourse() != null ? day.getCourse().getName() : null)
                .dayNumber(day.getDayNumber())
                .plannedDate(day.getPlannedDate())
                .category(day.getCategory() != null ? day.getCategory() : "General")
                .topic(day.getTopic())
                .description(day.getDescription())
                .shortNotes(day.getShortNotes())
                .estimatedTimeMinutes(day.getEstimatedTimeMinutes())
                .status(day.getStatus())
                .computedStatus(effectiveStatus)
                .progressPercentage(progress)
                .completedLate(isCompletedLate)
                .totalTasks(total)
                .completedTasks(completed)
                .tasks(taskResponses)
                .isToday(isDayToday)
                .isPast(isDayPast)
                .isFuture(isDayFuture)
                .createdAt(day.getCreatedAt())
                .updatedAt(day.getUpdatedAt())
                .build();
    }
}
