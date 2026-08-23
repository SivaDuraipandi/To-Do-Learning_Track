package com.learningplanner.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Health-check endpoint.
 * GET /api/health → {"status":"UP","service":"learning-planner","timestamp":"..."}
 */
@RestController
@RequestMapping("/api")
public class HealthController {

    @GetMapping("/health")
    public ResponseEntity<Map<String, String>> health() {
        Map<String, String> response = Map.of(
                "status", "UP",
                "service", "learning-planner",
                "phase", "1",
                "timestamp", LocalDateTime.now().toString()
        );
        return ResponseEntity.ok(response);
    }
}
