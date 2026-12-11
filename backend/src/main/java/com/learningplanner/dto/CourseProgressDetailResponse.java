package com.learningplanner.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * CourseProgressDetailResponse — aggregate response for the complete course progress page (/courses/:courseId).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CourseProgressDetailResponse {

    private CourseResponse course;

    private int overallProgress;
    private int totalDays;
    private int completedDays;
    private int remainingDays;
    private int missedDays;
    private Integer currentDayNumber;

    private int totalTasks;
    private int completedTasks;
    private int pendingTasks;
    private int missedTasks;

    private int totalMinutesPlanned;
    private int totalMinutesCompleted;

    @JsonProperty("isCourseCompleted")
    private boolean isCourseCompleted;

    @Builder.Default
    private List<CategoryProgressDto> categoryProgress = new ArrayList<>();

    @Builder.Default
    private List<CourseActivityEventDto> activityFeed = new ArrayList<>();

    @Builder.Default
    private List<LearningDayResponse> days = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategoryProgressDto {
        private String category;
        private int totalTasks;
        private int completedTasks;
        private int progressPercentage;
        private int totalMinutes;
        private int totalDays;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CourseActivityEventDto {
        private Long id;
        private Long taskId;
        private String taskName;
        private Integer dayNumber;
        private String category;
        private String type; // 'COMPLETED' or 'MISSED'
        private LocalDateTime timestamp;
        private LocalDate date;
        private LocalTime time;
        private String reason;
        private String note;
    }
}
