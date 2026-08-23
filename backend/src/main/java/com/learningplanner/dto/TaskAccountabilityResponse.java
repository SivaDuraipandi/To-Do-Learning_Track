package com.learningplanner.dto;

import com.learningplanner.entity.TaskAccountability;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskAccountabilityResponse {

    private Long id;
    private Long taskId;
    private String reason;
    private String additionalNote;
    private LocalDateTime recordedAt;
    private LocalDateTime createdAt;

    public static TaskAccountabilityResponse from(TaskAccountability record) {
        if (record == null) return null;
        return TaskAccountabilityResponse.builder()
                .id(record.getId())
                .taskId(record.getTask() != null ? record.getTask().getId() : null)
                .reason(record.getReason())
                .additionalNote(record.getAdditionalNote())
                .recordedAt(record.getRecordedAt())
                .createdAt(record.getCreatedAt())
                .build();
    }
}
