package com.learningplanner.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * GeneratePlanRequest — options for auto-generating day plan for a course based on its duration.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GeneratePlanRequest {

    /**
     * Number of days to generate (defaults to course.duration).
     */
    private Integer totalDays;

    /**
     * Start date (defaults to course.startDate).
     */
    private LocalDate startDate;

    /**
     * Default estimated time in minutes per day (defaults to 60).
     */
    @Builder.Default
    private Integer defaultEstimatedTime = 60;

    /**
     * Default category for generated days (e.g. Coding, Aptitude, SQL).
     */
    private String defaultCategory;

    /**
     * Topic title pattern/prefix (e.g. "Day Topic", or if null, "Day {n} — {Course Name} Study Session").
     */
    private String topicPrefix;

    /**
     * If true, deletes existing days for this course before generating.
     */
    @Builder.Default
    private boolean overwriteExisting = true;
}
