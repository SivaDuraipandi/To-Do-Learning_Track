package com.learningplanner.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * CalendarDateDetailResponse — detailed breakdown for a clicked date on the calendar.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CalendarDateDetailResponse {

    private LocalDate date;
    private String formattedDate;
    private String status; // "COMPLETED", "TODAY", "MISSED", "UPCOMING", "PARTIAL", "EMPTY"

    private int totalTasks;
    private int completedTasks;
    private int missedTasks;
    private int pendingTasks;
    private int progressPercentage;

    private int totalMinutesPlanned;
    private int totalMinutesCompleted;

    @Builder.Default
    private List<CalendarCourseDayDto> courseDays = new ArrayList<>();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CalendarCourseDayDto {
        private Long courseId;
        private String courseName;
        private Long learningDayId;
        private Integer dayNumber;
        private String topic;
        private String category;
        private String dayStatus;
        private int totalTasks;
        private int completedTasks;
        private List<TaskResponse> tasks;
    }
}
