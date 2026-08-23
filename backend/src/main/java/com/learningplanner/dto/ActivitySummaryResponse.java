package com.learningplanner.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/**
 * ActivitySummaryResponse — wrapper containing summary metrics and list of activities.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ActivitySummaryResponse {

    private int totalActivities;
    private int totalCompleted;
    private int totalMissed;
    private int totalMinutes;

    @Builder.Default
    private List<ActivityItemResponse> activities = new ArrayList<>();
}
