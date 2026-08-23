package com.learningplanner.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * MissTaskRequest — payload when marking a task incomplete/missed.
 * Enforces mandatory reason selection.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MissTaskRequest {

    @NotBlank(message = "Please select a reason before continuing.")
    @Size(max = 255, message = "Reason cannot exceed 255 characters")
    private String reason;

    @Size(max = 2000, message = "Additional note cannot exceed 2000 characters")
    private String additionalNote;
}
