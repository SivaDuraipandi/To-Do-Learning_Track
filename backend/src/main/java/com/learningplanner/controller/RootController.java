package com.learningplanner.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.view.RedirectView;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Root controller — redirects root URL to Swagger UI and provides API discovery at /api.
 */
@RestController
public class RootController {

    @GetMapping("/")
    public RedirectView redirectToSwagger() {
        return new RedirectView("/swagger-ui.html");
    }

    @GetMapping("/api")
    public ResponseEntity<Map<String, Object>> apiIndex() {
        Map<String, Object> index = new LinkedHashMap<>();
        index.put("name", "Personal Learning Planner & Accountability Portal API");
        index.put("version", "1.0.0");
        index.put("status", "UP");
        index.put("swaggerUI", "/swagger-ui.html");
        index.put("apiDocs", "/v3/api-docs");
        index.put("healthCheck", "/api/health");
        index.put("coursesEndpoint", "/api/courses");
        index.put("frontendUrl", "http://localhost:3000");
        return ResponseEntity.ok(index);
    }
}
