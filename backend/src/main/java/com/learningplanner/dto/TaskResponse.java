package com.learningplanner.dto;

import com.learningplanner.entity.Task;
import com.learningplanner.entity.TaskAccountability;
import com.learningplanner.entity.TaskStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.List;

/**
 * TaskResponse — outbound DTO representing a task with completion timestamps and accountability metadata.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskResponse {

    private Long id;
    private Long learningDayId;
    private Integer dayNumber;
    private LocalDate plannedDate;
    private Long courseId;
    private String courseName;
    private String category;

    private String taskName;
    private String description;
    private Integer estimatedDurationMinutes;
    private TaskStatus status;

    private boolean completed;
    private boolean missed;
    private boolean today;
    private boolean completedLate;

    private LocalDateTime completedAt;
    private LocalDate completedDate;
    private LocalTime completedTime;

    private TaskAccountabilityResponse latestAccountability;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static TaskResponse from(Task task) {
        if (task == null) return null;

        LocalDate today = LocalDate.now();
        LocalDate plannedDate = task.getLearningDay() != null ? task.getLearningDay().getPlannedDate() : null;
        boolean isDayToday = plannedDate != null && plannedDate.isEqual(today);

        TaskAccountabilityResponse accountability = null;
        boolean hasAccountability = false;
        if (task.getAccountabilityRecords() != null && !task.getAccountabilityRecords().isEmpty()) {
            hasAccountability = true;
            List<TaskAccountability> records = task.getAccountabilityRecords();
            TaskAccountability latest = records.stream()
                    .max(Comparator.comparing(TaskAccountability::getRecordedAt, Comparator.nullsFirst(Comparator.naturalOrder())))
                    .orElse(records.get(records.size() - 1));
            accountability = TaskAccountabilityResponse.from(latest);
        }

        boolean isCompleted = task.getStatus() == TaskStatus.COMPLETED;
        boolean isCompletedLate = false;
        if (isCompleted) {
            if (task.isCompletedLate()) {
                isCompletedLate = true;
            } else if (task.getCompletedDate() != null && plannedDate != null && task.getCompletedDate().isAfter(plannedDate)) {
                isCompletedLate = true;
            } else if (hasAccountability) {
                isCompletedLate = true;
            }
        }

        return TaskResponse.builder()
                .id(task.getId())
                .learningDayId(task.getLearningDay() != null ? task.getLearningDay().getId() : null)
                .dayNumber(task.getLearningDay() != null ? task.getLearningDay().getDayNumber() : null)
                .plannedDate(plannedDate)
                .courseId(task.getLearningDay() != null && task.getLearningDay().getCourse() != null ? task.getLearningDay().getCourse().getId() : null)
                .courseName(task.getLearningDay() != null && task.getLearningDay().getCourse() != null ? task.getLearningDay().getCourse().getName() : "")
                .category(task.getLearningDay() != null ? task.getLearningDay().getCategory() : "General")
                .taskName(task.getTaskName())
                .description(task.getDescription())
                .estimatedDurationMinutes(task.getEstimatedDurationMinutes())
                .status(task.getStatus())
                .completed(isCompleted)
                .missed(task.getStatus() == TaskStatus.MISSED)
                .today(isDayToday)
                .completedLate(isCompletedLate)
                .completedAt(task.getCompletedAt())
                .completedDate(task.getCompletedDate())
                .completedTime(task.getCompletedTime())
                .latestAccountability(accountability)
                .createdAt(task.getCreatedAt())
                .updatedAt(task.getUpdatedAt())
                .build();
    }
}
