package com.learningplanner.controller;

import com.learningplanner.dto.ActivityItemResponse;
import com.learningplanner.dto.ActivitySummaryResponse;
import com.learningplanner.service.ActivityService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

/**
 * ActivityController — REST endpoints for activity history and recent activity widget.
 */
@RestController
@RequestMapping("/api/activity")
@RequiredArgsConstructor
public class ActivityController {

    private final ActivityService activityService;

    @GetMapping
    public ResponseEntity<ActivitySummaryResponse> getActivities(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "desc") String sort) {

        return ResponseEntity.ok(activityService.getActivities(status, courseId, from, to, sort));
    }

    @GetMapping("/recent")
    public ResponseEntity<List<ActivityItemResponse>> getRecentActivities(
            @RequestParam(defaultValue = "5") int limit) {

        return ResponseEntity.ok(activityService.getRecentActivities(limit));
    }
}
