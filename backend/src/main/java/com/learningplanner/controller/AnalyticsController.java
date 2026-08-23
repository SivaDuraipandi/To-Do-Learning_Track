package com.learningplanner.controller;

import com.learningplanner.dto.AnalyticsOverviewResponse;
import com.learningplanner.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * AnalyticsController — REST endpoints for learning analytics, streaks, category breakdowns, and accountability insights.
 */
@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/overview")
    public ResponseEntity<AnalyticsOverviewResponse> getAnalyticsOverview(
            @RequestParam(required = false, defaultValue = "this_week") String timeframe,
            @RequestParam(required = false) Long courseId) {

        return ResponseEntity.ok(analyticsService.getAnalyticsOverview(timeframe, courseId));
    }
}
