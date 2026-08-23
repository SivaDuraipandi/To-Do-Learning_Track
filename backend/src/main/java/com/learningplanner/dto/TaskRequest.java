package com.learningplanner.dto;

import com.learningplanner.entity.TaskStatus;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * TaskRequest — payload for creating or updating a task under a learning day.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskRequest {

    @NotBlank(message = "Task name is required")
    @Size(min = 2, max = 255, message = "Task name must be between 2 and 255 characters")
    private String taskName;

    @Size(max = 2000, message = "Description cannot exceed 2000 characters")
    private String description;

    @Min(value = 1, message = "Estimated duration must be at least 1 minute")
    @Max(value = 1440, message = "Estimated duration cannot exceed 1440 minutes")
    @Builder.Default
    private Integer estimatedDurationMinutes = 30;

    private TaskStatus status;
}
