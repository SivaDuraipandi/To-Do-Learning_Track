package com.learningplanner.controller;

import com.learningplanner.dto.MissTaskRequest;
import com.learningplanner.dto.TaskAccountabilityResponse;
import com.learningplanner.dto.TaskRequest;
import com.learningplanner.dto.TaskResponse;
import com.learningplanner.service.TaskService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * TaskController — REST APIs for task management, completion, and accountability.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;

    // ── GET ALL TASKS FOR A DAY ──────────────────────────────────────────────

    @GetMapping("/days/{dayId}/tasks")
    public ResponseEntity<List<TaskResponse>> getTasksForDay(@PathVariable Long dayId) {
        return ResponseEntity.ok(taskService.getTasksForDay(dayId));
    }

    // ── CREATE TASK FOR A DAY ────────────────────────────────────────────────

    @PostMapping("/days/{dayId}/tasks")
    public ResponseEntity<TaskResponse> createTask(
            @PathVariable Long dayId,
            @Valid @RequestBody TaskRequest request) {
        TaskResponse created = taskService.createTask(dayId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // ── GET SINGLE TASK ──────────────────────────────────────────────────────

    @GetMapping("/tasks/{taskId}")
    public ResponseEntity<TaskResponse> getTask(@PathVariable Long taskId) {
        return ResponseEntity.ok(taskService.getTaskById(taskId));
    }

    // ── UPDATE TASK ──────────────────────────────────────────────────────────

    @PutMapping("/tasks/{taskId}")
    public ResponseEntity<TaskResponse> updateTask(
            @PathVariable Long taskId,
            @Valid @RequestBody TaskRequest request) {
        return ResponseEntity.ok(taskService.updateTask(taskId, request));
    }

    // ── DELETE TASK ──────────────────────────────────────────────────────────

    @DeleteMapping("/tasks/{taskId}")
    public ResponseEntity<Map<String, String>> deleteTask(@PathVariable Long taskId) {
        taskService.deleteTask(taskId);
        return ResponseEntity.ok(Map.of(
                "message", "Task deleted successfully",
                "taskId", String.valueOf(taskId)
        ));
    }

    // ── COMPLETE TASK ────────────────────────────────────────────────────────

    @PostMapping("/tasks/{taskId}/complete")
    public ResponseEntity<TaskResponse> completeTask(@PathVariable Long taskId) {
        TaskResponse completed = taskService.completeTask(taskId);
        return ResponseEntity.ok(completed);
    }

    // ── RESET TASK TO PENDING ────────────────────────────────────────────────

    @PostMapping("/tasks/{taskId}/pending")
    public ResponseEntity<TaskResponse> resetTask(@PathVariable Long taskId) {
        TaskResponse reset = taskService.resetTask(taskId);
        return ResponseEntity.ok(reset);
    }

    // ── MARK TASK AS MISSED WITH ACCOUNTABILITY REASON ────────────────────────

    @PostMapping("/tasks/{taskId}/miss")
    public ResponseEntity<TaskResponse> markTaskMissed(
            @PathVariable Long taskId,
            @Valid @RequestBody MissTaskRequest request) {
        TaskResponse missed = taskService.markTaskMissed(taskId, request);
        return ResponseEntity.ok(missed);
    }

    // ── GET TASK ACCOUNTABILITY RECORD ───────────────────────────────────────

    @GetMapping("/tasks/{taskId}/accountability")
    public ResponseEntity<TaskAccountabilityResponse> getAccountability(@PathVariable Long taskId) {
        TaskAccountabilityResponse record = taskService.getTaskAccountability(taskId);
        if (record == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(record);
    }
}
