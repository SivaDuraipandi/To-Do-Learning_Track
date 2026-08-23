package com.learningplanner.repository;

import com.learningplanner.entity.Course;
import com.learningplanner.entity.CourseStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * CourseRepository — Spring Data JPA repository for Course entities.
 *
 * Phase 2: basic CRUD + status-based queries.
 * Phase 3+: add custom queries for day-plan statistics.
 */
@Repository
public interface CourseRepository extends JpaRepository<Course, Long> {

    /**
     * Returns all courses that do NOT have the given status.
     * Used to exclude ARCHIVED courses from the main listing.
     */
    List<Course> findByStatusNotOrderByCreatedAtDesc(CourseStatus status);

    /**
     * Returns all courses with a specific status, ordered by creation date.
     */
    List<Course> findByStatusOrderByCreatedAtDesc(CourseStatus status);

    /**
     * Returns all courses ordered by creation date descending.
     */
    List<Course> findAllByOrderByCreatedAtDesc();
}
