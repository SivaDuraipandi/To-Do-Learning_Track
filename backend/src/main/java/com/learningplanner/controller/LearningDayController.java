package com.learningplanner.controller;

import com.learningplanner.dto.*;
import com.learningplanner.service.LearningDayService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

/**
 * LearningDayController — REST APIs for managing course day-wise learning plans.
 * Base path: /api/courses/{courseId}/days
 */
@RestController
@RequestMapping("/api/courses/{courseId}/days")
@RequiredArgsConstructor
public class LearningDayController {

    private final LearningDayService learningDayService;

    // ── GET ALL DAYS ─────────────────────────────────────────────────────────

    @GetMapping
    public ResponseEntity<List<LearningDayResponse>> getDaysForCourse(@PathVariable Long courseId) {
        return ResponseEntity.ok(learningDayService.getDaysForCourse(courseId));
    }

    // ── GET SINGLE DAY ───────────────────────────────────────────────────────

    @GetMapping("/{dayId}")
    public ResponseEntity<LearningDayResponse> getDay(
            @PathVariable Long courseId,
            @PathVariable Long dayId) {
        return ResponseEntity.ok(learningDayService.getDayById(courseId, dayId));
    }

    // ── CREATE SINGLE DAY ────────────────────────────────────────────────────

    @PostMapping
    public ResponseEntity<LearningDayResponse> createDay(
            @PathVariable Long courseId,
            @Valid @RequestBody LearningDayRequest request) {
        LearningDayResponse created = learningDayService.createDay(courseId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // ── UPDATE DAY ───────────────────────────────────────────────────────────

    @PutMapping("/{dayId}")
    public ResponseEntity<LearningDayResponse> updateDay(
            @PathVariable Long courseId,
            @PathVariable Long dayId,
            @Valid @RequestBody LearningDayRequest request) {
        return ResponseEntity.ok(learningDayService.updateDay(courseId, dayId, request));
    }

    // ── COMPLETE DAY ─────────────────────────────────────────────────────────

    @PostMapping("/{dayId}/complete")
    public ResponseEntity<LearningDayResponse> completeDay(
            @PathVariable Long courseId,
            @PathVariable Long dayId) {
        return ResponseEntity.ok(learningDayService.completeDay(courseId, dayId));
    }

    // ── DELETE DAY ───────────────────────────────────────────────────────────

    @DeleteMapping("/{dayId}")
    public ResponseEntity<Map<String, String>> deleteDay(
            @PathVariable Long courseId,
            @PathVariable Long dayId) {
        learningDayService.deleteDay(courseId, dayId);
        return ResponseEntity.ok(Map.of(
                "message", "Learning day deleted successfully",
                "dayId", String.valueOf(dayId)
        ));
    }

    // ── BULK GENERATE DAY PLAN ───────────────────────────────────────────────

    @PostMapping("/generate")
    public ResponseEntity<List<LearningDayResponse>> generateDayPlan(
            @PathVariable Long courseId,
            @RequestBody(required = false) GeneratePlanRequest request) {
        if (request == null) {
            request = new GeneratePlanRequest();
        }
        List<LearningDayResponse> generated = learningDayService.generateDayPlan(courseId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(generated);
    }

    // ── IMPORT CSV / EXCEL ───────────────────────────────────────────────────

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<BulkImportResult> importPlan(
            @PathVariable Long courseId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "overwrite", defaultValue = "true") boolean overwrite) {
        BulkImportResult result = learningDayService.importPlanFromFile(courseId, file, overwrite);
        return ResponseEntity.ok(result);
    }

    // ── SAMPLE CSV TEMPLATE DOWNLOAD ─────────────────────────────────────────

    @GetMapping("/template")
    public ResponseEntity<byte[]> downloadTemplate(@PathVariable Long courseId) {
        String csvContent = "Day,Category,Topic,Description,EstimatedTime\n" +
                "1,Coding,Python Functions & Recursion,Deep dive into recursion and call stack,90\n" +
                "2,Aptitude,Time & Work Problems,Practice unitary method and efficiency formulas,60\n" +
                "3,SQL,Subqueries & CTEs,Complex queries and nested joins,60\n" +
                "4,Coding,Binary Search Algorithms,Implement binary search variations,75\n" +
                "5,Aptitude,Percentages & Profit/Loss,Solve 25 practice questions,45\n";

        byte[] bytes = csvContent.getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"learning_plan_template.csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(bytes);
    }
}
