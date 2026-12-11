package com.learningplanner.dto;

import com.learningplanner.entity.CourseStatus;
import jakarta.validation.constraints.*;
import lombok.Data;

import java.time.LocalDate;

/**
 * CourseRequest — inbound DTO for creating or updating a Course.
 * All validation annotations run before the controller method body executes.
 */
@Data
public class CourseRequest {

    @NotBlank(message = "Course name is required")
    @Size(min = 2, max = 200, message = "Course name must be between 2 and 200 characters")
    private String name;

    @Size(max = 2000, message = "Description must not exceed 2000 characters")
    private String description;

    @Size(max = 1000, message = "YouTube URL must not exceed 1000 characters")
    private String youtubeUrl;

    @Size(max = 1000, message = "ChatGPT URL must not exceed 1000 characters")
    private String chatgptUrl;

    @Size(max = 1000, message = "Resource URL must not exceed 1000 characters")
    private String resourceUrl;

    @NotNull(message = "Duration is required")
    @Min(value = 1,   message = "Duration must be at least 1 day")
    @Max(value = 1000, message = "Duration cannot exceed 1000 days")
    private Integer duration;

    @NotNull(message = "Start date is required")
    private LocalDate startDate;

    /**
     * Optional: if not provided, endDate = startDate + duration - 1.
     */
    private LocalDate endDate;

    /**
     * Defaults to ACTIVE if not provided.
     */
    private CourseStatus status;
}
