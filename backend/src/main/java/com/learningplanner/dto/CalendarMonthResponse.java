package com.learningplanner.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * CalendarMonthResponse — monthly aggregate showing daily status indicators across a calendar grid.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CalendarMonthResponse {

    private String yearMonth; // e.g. "2026-08"
    private int year;
    private int month;
    private LocalDate todayDate;

    private int totalCompletedDays;
    private int totalMissedDays;
    private int totalUpcomingDays;
    private int totalPartialDays;
    private int totalMonthScheduledDays;
    private int totalMonthCompletedDays;

    @Builder.Default
    private Map<String, CalendarDaySummaryDto> days = new HashMap<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CalendarDaySummaryDto {
        private String date; // "YYYY-MM-DD"
        private int dayOfMonth;
        private String status; // "COMPLETED", "TODAY", "MISSED", "UPCOMING", "PARTIAL", "NONE"
        private int totalTasks;
        private int completedTasks;
        private int missedTasks;
        private int pendingTasks;
        private int progressPercentage;
        private int totalScheduledDays;
        private int completedScheduledDays;
        @JsonProperty("isLeaveDay")
        private boolean isLeaveDay;
        private String leaveReason;
        private List<String> courseNames;
    }
}
