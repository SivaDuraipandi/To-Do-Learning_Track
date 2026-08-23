package com.learningplanner.entity;

/**
 * TaskStatus — lifecycle status of a single task within a learning day.
 *
 * PENDING     — not yet started
 * IN_PROGRESS — actively being worked on
 * COMPLETED   — finished by the learner
 * MISSED      — planned day has passed or manually marked missed with accountability reason
 */
public enum TaskStatus {
    PENDING,
    IN_PROGRESS,
    COMPLETED,
    MISSED
}
