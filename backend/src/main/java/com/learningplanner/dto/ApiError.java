package com.learningplanner.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * ApiError — standard error response shape returned for all 4xx/5xx responses.
 * Frontend reads the "message" and "errors" fields to show validation feedback.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApiError {

    /** HTTP status code */
    private int status;

    /** Human-readable error message */
    private String message;

    /** Field-level validation errors: { "fieldName": "error message" } */
    private Map<String, String> errors;

    /** Timestamp of the error */
    private String timestamp;
}
