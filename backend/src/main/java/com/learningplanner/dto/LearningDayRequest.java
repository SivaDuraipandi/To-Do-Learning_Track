package com.learningplanner.dto;

import com.learningplanner.entity.DayStatus;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * LearningDayRequest — payload for creating or updating a learning day.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LearningDayRequest {

    @NotNull(message = "Day number is required")
    @Min(value = 1, message = "Day number must be at least 1")
    @Max(value = 1000, message = "Day number cannot exceed 1000")
    private Integer dayNumber;

    @NotNull(message = "Planned date is required")
    private LocalDate plannedDate;

    @Size(max = 100, message = "Category cannot exceed 100 characters")
    private String category;

    @NotBlank(message = "Topic is required")
    @Size(min = 2, max = 255, message = "Topic must be between 2 and 255 characters")
    private String topic;

    @Size(max = 2000, message = "Description cannot exceed 2000 characters")
    private String description;

    @Size(max = 2000, message = "Short notes cannot exceed 2000 characters")
    private String shortNotes;

    @Min(value = 5, message = "Estimated study time must be at least 5 minutes")
    @Max(value = 1440, message = "Estimated study time cannot exceed 1440 minutes (24 hours)")
    private Integer estimatedTimeMinutes;

    private DayStatus status;
}
