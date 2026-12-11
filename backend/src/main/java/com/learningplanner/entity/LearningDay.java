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
 * LearningDay — represents one day in a course's syllabus/plan.
 * Table: learning_days
 */
@Entity
@Table(
    name = "learning_days",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_course_day_number", columnNames = {"course_id", "day_number"})
    },
    indexes = {
        @Index(name = "idx_course_day", columnList = "course_id, day_number"),
        @Index(name = "idx_course_planned_date", columnList = "course_id, planned_date")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LearningDay {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    /**
     * Day sequence number (e.g. 1, 2, 3, ... 30).
     */
    @Column(name = "day_number", nullable = false)
    private Integer dayNumber;

    /**
     * Date this day's learning is scheduled for.
     */
    @Column(name = "planned_date", nullable = false)
    private LocalDate plannedDate;

    /**
     * Subject / Category (e.g. Aptitude, Coding, Python, SQL, Communication, etc.)
     */
    @Column(length = 100)
    private String category;

    /**
     * Topic or lesson title for this day.
     */
    @Column(nullable = false, length = 255)
    private String topic;

    /**
     * Optional subtopics, notes, or assignment description.
     */
    @Column(length = 2000)
    private String description;

    /**
     * Optional personal study notes / quick revision summary for this day.
     */
    @Column(name = "short_notes", length = 2000)
    private String shortNotes;

    /**
     * Estimated study duration in minutes (e.g. 45, 60, 90).
     */
    @Column(name = "estimated_time_minutes", nullable = false)
    @Builder.Default
    private Integer estimatedTimeMinutes = 60;

    /**
     * Status of this day.
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private DayStatus status = DayStatus.UPCOMING;

    /**
     * Day-level completion progress percentage (0-100).
     */
    @Column(name = "progress_percentage", nullable = false)
    @Builder.Default
    private Integer progressPercentage = 0;

    @OneToMany(mappedBy = "learningDay", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("createdAt ASC")
    @Builder.Default
    private List<Task> tasks = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public void addTask(Task task) {
        tasks.add(task);
        task.setLearningDay(this);
    }

    public void removeTask(Task task) {
        tasks.remove(task);
        task.setLearningDay(null);
    }
}
