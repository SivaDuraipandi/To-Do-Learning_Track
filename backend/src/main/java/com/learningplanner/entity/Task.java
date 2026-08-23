package com.learningplanner.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Task — represents an individual action item under a LearningDay.
 * Table: tasks
 */
@Entity
@Table(
    name = "tasks",
    indexes = {
        @Index(name = "idx_task_day", columnList = "learning_day_id"),
        @Index(name = "idx_task_status", columnList = "status"),
        @Index(name = "idx_task_completed_date", columnList = "completed_date")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "learning_day_id", nullable = false)
    private LearningDay learningDay;

    @Column(name = "task_name", nullable = false, length = 255)
    private String taskName;

    @Column(length = 2000)
    private String description;

    @Column(name = "estimated_duration_minutes", nullable = false)
    @Builder.Default
    private Integer estimatedDurationMinutes = 30;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private TaskStatus status = TaskStatus.PENDING;

    /**
     * Exact timestamp when the task was completed.
     */
    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    /**
     * Calendar date when the task was completed.
     */
    @Column(name = "completed_date")
    private LocalDate completedDate;

    /**
     * Time of day when the task was completed.
     */
    @Column(name = "completed_time")
    private LocalTime completedTime;

    /**
     * Whether the task was completed after its planned date.
     */
    @Column(name = "completed_late")
    @Builder.Default
    private Boolean completedLate = Boolean.FALSE;

    public boolean isCompletedLate() {
        return Boolean.TRUE.equals(this.completedLate);
    }

    @OneToMany(mappedBy = "task", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("recordedAt DESC")
    @Builder.Default
    private List<TaskAccountability> accountabilityRecords = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public void addAccountability(TaskAccountability accountability) {
        accountabilityRecords.add(accountability);
        accountability.setTask(this);
    }
}
