package com.learningplanner.entity;

/**
 * DayStatus — lifecycle status of a single LearningDay.
 *
 * UPCOMING    — planned for a future date
 * TODAY       — scheduled for today
 * IN_PROGRESS — currently being studied today
 * COMPLETED   — finished by the learner (Phase 4 action)
 * MISSED      — scheduled date has passed without completion
 */
public enum DayStatus {
    UPCOMING,
    TODAY,
    IN_PROGRESS,
    COMPLETED,
    MISSED
}
