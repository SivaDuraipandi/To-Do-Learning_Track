package com.learningplanner.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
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
    private int totalScheduledDays;
    private int completedScheduledDays;

    @JsonProperty("isLeaveDay")
    private boolean isLeaveDay;
    private String leaveReason;
    private LocalDate leaveStartDate;
    private LocalDate leaveEndDate;
    private Long leaveRecordId;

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
        private String shortNotes;
        private String dayStatus;
        private boolean completed;
        private boolean completedLate;
        private int totalTasks;
        private int completedTasks;
        private List<TaskResponse> tasks;
    }
}
