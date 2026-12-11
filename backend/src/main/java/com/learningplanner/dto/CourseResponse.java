package com.learningplanner.dto;

import com.learningplanner.entity.Course;
import com.learningplanner.entity.CourseStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * CourseResponse — outbound DTO returned to the frontend.
 * Contains all displayable fields. Never exposes internal Hibernate proxies.
 */
@Data
@Builder
public class CourseResponse {

    private Long id;
    private String name;
    private String description;
    private String youtubeUrl;
    private String chatgptUrl;
    private String resourceUrl;
    private Integer duration;
    private LocalDate startDate;
    private LocalDate endDate;
    private CourseStatus status;
    private Integer progress;
    private Integer completedDays;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    /**
     * Static factory — maps a Course entity to this DTO.
     */
    public static CourseResponse from(Course course) {
        return CourseResponse.builder()
                .id(course.getId())
                .name(course.getName())
                .description(course.getDescription())
                .youtubeUrl(course.getYoutubeUrl())
                .chatgptUrl(course.getChatgptUrl())
                .resourceUrl(course.getResourceUrl())
                .duration(course.getDuration())
                .startDate(course.getStartDate())
                .endDate(course.getEndDate())
                .status(course.getStatus())
                .progress(course.getProgress())
                .completedDays(course.getCompletedDays())
                .createdAt(course.getCreatedAt())
                .updatedAt(course.getUpdatedAt())
                .build();
    }
}
