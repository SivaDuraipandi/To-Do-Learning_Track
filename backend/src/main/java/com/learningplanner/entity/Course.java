package com.learningplanner.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Course — core entity representing a learning course.
 * Table: courses
 */
@Entity
@Table(name = "courses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Course {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Human-readable course title.
     * e.g. "Python Programming", "SQL Mastery"
     */
    @Column(nullable = false, length = 200)
    private String name;

    /**
     * Optional description / syllabus overview.
     */
    @Column(length = 2000)
    private String description;

    @Column(name = "youtube_url", length = 1000)
    private String youtubeUrl;

    @Column(name = "chatgpt_url", length = 1000)
    private String chatgptUrl;

    @Column(name = "resource_url", length = 1000)
    private String resourceUrl;

    /**
     * Duration in days (e.g. 30, 60, 90, 120).
     * Used to auto-calculate endDate from startDate.
     */
    @Column(nullable = false)
    private Integer duration;

    /**
     * The date the learner intends to (or did) begin the course.
     */
    @Column(nullable = false)
    private LocalDate startDate;

    /**
     * Calculated or manually set end date.
     * Typically = startDate + duration - 1 day.
     */
    @Column
    private LocalDate endDate;

    /**
     * Lifecycle status of the course.
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private CourseStatus status = CourseStatus.ACTIVE;

    /**
     * Progress percentage (0–100).
     */
    @Column(nullable = false)
    @Builder.Default
    private Integer progress = 0;

    /**
     * Number of days completed so far.
     */
    @Column(nullable = false)
    @Builder.Default
    private Integer completedDays = 0;

    /**
     * Day-wise learning plan entries.
     */
    @OneToMany(mappedBy = "course", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("dayNumber ASC")
    @Builder.Default
    private List<LearningDay> learningDays = new ArrayList<>();

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    public void addLearningDay(LearningDay day) {
        learningDays.add(day);
        day.setCourse(this);
    }

    public void removeLearningDay(LearningDay day) {
        learningDays.remove(day);
        day.setCourse(null);
    }
}
