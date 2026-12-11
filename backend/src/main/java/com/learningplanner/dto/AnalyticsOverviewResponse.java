package com.learningplanner.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/**
 * AnalyticsOverviewResponse — comprehensive analytics & accountability insight report.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalyticsOverviewResponse {

    // High-level summary
    private int overallCompletionRate;
    private int totalCourses;
    private int activeCourses;
    private int completedCourses;

    private int totalTasks;
    private int completedTasks;
    private int missedTasks;
    private int pendingTasks;

    private int totalDays;
    private int completedDays;
    private int dayCompletionRate;

    private int totalMinutesPlanned;
    private int totalMinutesCompleted;

    // Streak system
    private int currentStreak;
    private int longestStreak;
    @Builder.Default
    private List<Boolean> recent28DaysStreak = new ArrayList<>();

    // Category breakdown
    @Builder.Default
    private List<CategoryAnalyticsDto> categoryBreakdown = new ArrayList<>();

    // Accountability reasons analysis
    private ReasonAnalysisDto reasonAnalysis;

    // Timeframe insights
    private TimeframeAnalyticsDto timeframeData;

    // Course summary list for dropdown selection
    @Builder.Default
    private List<CourseAnalyticsSummaryDto> courses = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategoryAnalyticsDto {
        private String category;
        private int completedTasks;
        private int totalTasks;
        private int completionPercentage;
        private int totalMinutes;
        private int totalDays;
        private String color;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReasonAnalysisDto {
        private String mostCommonReason;
        private int mostCommonCount;
        private String insightText;
        private int totalMissedLogged;
        @Builder.Default
        private List<ReasonCountDto> reasons = new ArrayList<>();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReasonCountDto {
        private String reason;
        private int count;
        private int percentage;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TimeframeAnalyticsDto {
        private String timeframe; // "this_week", "last_week", "this_month", "last_month", "all"
        private String label;
        private int tasksPlanned;
        private int tasksCompleted;
        private int tasksMissed;
        private int completionRate;
        private int minutesCompleted;
        @Builder.Default
        private List<DayActivityBarDto> dayBars = new ArrayList<>();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DayActivityBarDto {
        private String dayLabel; // "Mon", "Tue"
        private String date; // "2026-08-18"
        private int minutes;
        private int completedTasks;
        @JsonProperty("isToday")
        private boolean isToday;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CourseAnalyticsSummaryDto {
        private Long id;
        private String name;
        private int progress;
        private int completedTasks;
        private int totalTasks;
        private int completedDays;
        private int totalDays;
        private int missedTasks;
        private int totalMinutes;
        private String status;
    }
}
