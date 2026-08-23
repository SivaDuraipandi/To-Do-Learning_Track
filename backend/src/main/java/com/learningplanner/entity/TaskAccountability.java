package com.learningplanner.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * TaskAccountability — stores the mandatory reason and notes when a task is marked missed/incomplete.
 * Table: task_accountability
 */
@Entity
@Table(
    name = "task_accountability",
    indexes = {
        @Index(name = "idx_accountability_task", columnList = "task_id"),
        @Index(name = "idx_accountability_recorded_at", columnList = "recorded_at")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskAccountability {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "task_id", nullable = false)
    private Task task;

    /**
     * Selected reason for not completing the task.
     * e.g. "Didn't have enough time", "Topic was difficult", "Had another priority", etc.
     */
    @Column(nullable = false, length = 255)
    private String reason;

    /**
     * Optional additional notes/context provided by user.
     */
    @Column(name = "additional_note", length = 2000)
    private String additionalNote;

    /**
     * Date/time when the missed reason was submitted.
     */
    @Column(name = "recorded_at", nullable = false)
    private LocalDateTime recordedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
}
