package com.learningplanner.entity;

/**
 * Represents the lifecycle status of a Course.
 * ACTIVE   — currently being studied
 * PAUSED   — temporarily stopped
 * COMPLETED — fully finished
 * ARCHIVED  — soft-deleted / hidden from main listing
 */
public enum CourseStatus {
    ACTIVE,
    PAUSED,
    COMPLETED,
    ARCHIVED
}
