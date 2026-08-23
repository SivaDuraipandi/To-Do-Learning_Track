package com.learningplanner.dto;

import com.learningplanner.entity.TaskStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/**
 * ActivityItemResponse — detailed representation of a completed or missed learning event.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActivityItemResponse {

    private Long id;
    private Long taskId;
    private String taskName;
    private String description;
    private Integer dayNumber;
    private LocalDate plannedDate;

    private Long courseId;
    private String courseName;
    private String category;

    private TaskStatus status;
    private String type; // 'COMPLETED' or 'MISSED'

    private LocalDateTime eventTimestamp;
    private LocalDate eventDate;
    private LocalTime completedTime;
    private Integer estimatedDurationMinutes;

    private String missedReason;
    private String missedNote;
}
