package com.learningplanner.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardSummaryResponse {

    private String userName;
    private int overallProgress;
    private int streak;

    private int completedTasksCount;
    private int pendingTasksCount;
    private int todayTasksCount;
    private int missedTasksCount;

    private int todayDaysCount;
    private int todayCompletedDaysCount;
    private int overallDayProgress;
    @JsonProperty("isLeaveDay")
    private boolean isLeaveDay;
    private String leaveReason;

    @Builder.Default
    private List<LearningDayResponse> todayLearningDays = new ArrayList<>();

    @Builder.Default
    private List<TaskResponse> todayTasks = new ArrayList<>();

    @Builder.Default
    private List<CourseProgressDto> courses = new ArrayList<>();

    @Builder.Default
    private List<WeeklyDaySummaryDto> weeklySummary = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CourseProgressDto {
        private Long id;
        private String name;
        private int progress;
        private int totalDays;
        private int completedDays;
        private String category;
        private String status;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WeeklyDaySummaryDto {
        private String day;
        private int minutes;
        @JsonProperty("isToday")
        private boolean isToday;
    }
}
