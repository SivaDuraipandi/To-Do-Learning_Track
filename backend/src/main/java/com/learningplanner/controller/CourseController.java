package com.learningplanner.controller;

import com.learningplanner.dto.CourseRequest;
import com.learningplanner.dto.CourseResponse;
import com.learningplanner.service.CourseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * CourseController — REST API for Course CRUD operations.
 *
 * Base path: /api/courses
 *
 * GET    /api/courses              → list all (non-archived by default)
 * GET    /api/courses?all=true     → list all including archived
 * GET    /api/courses/{id}         → get single course
 * POST   /api/courses              → create course
 * PUT    /api/courses/{id}         → full update
 * PATCH  /api/courses/{id}/archive → soft-delete (set status=ARCHIVED)
 * DELETE /api/courses/{id}         → hard delete
 */
@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
public class CourseController {

    private final CourseService courseService;

    // ── GET ALL ──────────────────────────────────────────────────────────────

    @GetMapping
    public ResponseEntity<List<CourseResponse>> getAllCourses(
            @RequestParam(name = "all", defaultValue = "false") boolean all) {
        return ResponseEntity.ok(courseService.getAllCourses(all));
    }

    // ── GET BY ID ────────────────────────────────────────────────────────────

    @GetMapping("/{id}")
    public ResponseEntity<CourseResponse> getCourse(@PathVariable Long id) {
        return ResponseEntity.ok(courseService.getCourseById(id));
    }

    // ── CREATE ───────────────────────────────────────────────────────────────

    @PostMapping
    public ResponseEntity<CourseResponse> createCourse(@Valid @RequestBody CourseRequest request) {
        CourseResponse created = courseService.createCourse(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // ── UPDATE ───────────────────────────────────────────────────────────────

    @PutMapping("/{id}")
    public ResponseEntity<CourseResponse> updateCourse(
            @PathVariable Long id,
            @Valid @RequestBody CourseRequest request) {
        return ResponseEntity.ok(courseService.updateCourse(id, request));
    }

    // ── PROGRESS DETAIL ─────────────────────────────────────────────────────

    @GetMapping("/{id}/progress-detail")
    public ResponseEntity<com.learningplanner.dto.CourseProgressDetailResponse> getCourseProgressDetail(
            @PathVariable Long id) {
        return ResponseEntity.ok(courseService.getCourseProgressDetail(id));
    }

    // ── ARCHIVE (soft delete) ────────────────────────────────────────────────

    @PatchMapping("/{id}/archive")
    public ResponseEntity<CourseResponse> archiveCourse(@PathVariable Long id) {
        return ResponseEntity.ok(courseService.archiveCourse(id));
    }

    // ── UNARCHIVE ────────────────────────────────────────────────────────────

    @PatchMapping("/{id}/unarchive")
    public ResponseEntity<CourseResponse> unarchiveCourse(@PathVariable Long id) {
        return ResponseEntity.ok(courseService.unarchiveCourse(id));
    }

    // ── DELETE (hard delete) ─────────────────────────────────────────────────

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteCourse(@PathVariable Long id) {
        courseService.deleteCourse(id);
        return ResponseEntity.ok(Map.of(
                "message", "Course deleted successfully",
                "id", String.valueOf(id)
        ));
    }
}
