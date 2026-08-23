package com.learningplanner.service;

import com.learningplanner.dto.MissTaskRequest;
import com.learningplanner.dto.TaskAccountabilityResponse;
import com.learningplanner.dto.TaskRequest;
import com.learningplanner.dto.TaskResponse;
import com.learningplanner.entity.*;
import com.learningplanner.exception.ResourceNotFoundException;
import com.learningplanner.repository.CourseRepository;
import com.learningplanner.repository.LearningDayRepository;
import com.learningplanner.repository.TaskAccountabilityRepository;
import com.learningplanner.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final LearningDayRepository learningDayRepository;
    private final CourseRepository courseRepository;
    private final TaskAccountabilityRepository taskAccountabilityRepository;

    // ── GET TASKS FOR DAY ────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksForDay(Long dayId) {
        verifyDayExists(dayId);
        List<Task> tasks = taskRepository.findByLearningDayIdOrderByCreatedAtAsc(dayId);
        return tasks.stream().map(TaskResponse::from).toList();
    }

    // ── GET SINGLE TASK ──────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public TaskResponse getTaskById(Long taskId) {
        Task task = findTaskOrThrow(taskId);
        return TaskResponse.from(task);
    }

    // ── CREATE TASK ──────────────────────────────────────────────────────────

    public TaskResponse createTask(Long dayId, TaskRequest request) {
        LearningDay day = findDayOrThrow(dayId);

        Task task = Task.builder()
                .learningDay(day)
                .taskName(request.getTaskName().trim())
                .description(request.getDescription() != null ? request.getDescription().trim() : null)
                .estimatedDurationMinutes(request.getEstimatedDurationMinutes() != null ? request.getEstimatedDurationMinutes() : 30)
                .status(request.getStatus() != null ? request.getStatus() : TaskStatus.PENDING)
                .build();

        Task saved = taskRepository.save(task);
        log.info("Created task id={} ('{}') for Day id={}", saved.getId(), saved.getTaskName(), dayId);

        recalculateProgress(day);
        return TaskResponse.from(saved);
    }

    // ── UPDATE TASK ──────────────────────────────────────────────────────────

    public TaskResponse updateTask(Long taskId, TaskRequest request) {
        Task task = findTaskOrThrow(taskId);

        task.setTaskName(request.getTaskName().trim());
        task.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        if (request.getEstimatedDurationMinutes() != null) {
            task.setEstimatedDurationMinutes(request.getEstimatedDurationMinutes());
        }
        if (request.getStatus() != null) {
            task.setStatus(request.getStatus());
            if (request.getStatus() == TaskStatus.COMPLETED && task.getCompletedAt() == null) {
                task.setCompletedAt(LocalDateTime.now());
                task.setCompletedDate(LocalDate.now());
                task.setCompletedTime(LocalTime.now());
            } else if (request.getStatus() != TaskStatus.COMPLETED) {
                task.setCompletedAt(null);
                task.setCompletedDate(null);
                task.setCompletedTime(null);
            }
        }

        Task saved = taskRepository.save(task);
        log.info("Updated task id={}", taskId);

        recalculateProgress(task.getLearningDay());
        return TaskResponse.from(saved);
    }

    // ── DELETE TASK ──────────────────────────────────────────────────────────

    public void deleteTask(Long taskId) {
        Task task = findTaskOrThrow(taskId);
        LearningDay day = task.getLearningDay();

        taskRepository.delete(task);
        log.info("Deleted task id={}", taskId);

        recalculateProgress(day);
    }

    // ── COMPLETE TASK ────────────────────────────────────────────────────────

    public TaskResponse completeTask(Long taskId) {
        Task task = findTaskOrThrow(taskId);

        LearningDay day = task.getLearningDay();
        LocalDate today = LocalDate.now();

        // Enforce: Cannot complete before assigned date
        if (day != null && day.getPlannedDate() != null && day.getPlannedDate().isAfter(today)) {
            throw new IllegalArgumentException(
                "Task is assigned for " + day.getPlannedDate() + ". You can only complete it on or after that date."
            );
        }

        LocalDateTime now = LocalDateTime.now();
        task.setStatus(TaskStatus.COMPLETED);
        task.setCompletedAt(now);
        task.setCompletedDate(now.toLocalDate());
        task.setCompletedTime(now.toLocalTime());

        // Mark completed late if completed after the planned date
        if (day != null && day.getPlannedDate() != null && day.getPlannedDate().isBefore(today)) {
            task.setCompletedLate(true);
        } else {
            task.setCompletedLate(false);
        }

        Task saved = taskRepository.save(task);
        log.info("Marked task id={} as COMPLETED at {} (late={})", taskId, now, task.isCompletedLate());

        recalculateProgress(task.getLearningDay());
        return TaskResponse.from(saved);
    }

    // ── RESET TASK TO PENDING ────────────────────────────────────────────────

    public TaskResponse resetTask(Long taskId) {
        Task task = findTaskOrThrow(taskId);

        task.setStatus(TaskStatus.PENDING);
        task.setCompletedAt(null);
        task.setCompletedDate(null);
        task.setCompletedTime(null);

        Task saved = taskRepository.save(task);
        log.info("Reset task id={} to PENDING", taskId);

        recalculateProgress(task.getLearningDay());
        return TaskResponse.from(saved);
    }

    // ── MARK TASK AS MISSED / INCOMPLETE WITH REASON ─────────────────────────

    public TaskResponse markTaskMissed(Long taskId, MissTaskRequest request) {
        Task task = findTaskOrThrow(taskId);

        if (request.getReason() == null || request.getReason().trim().isBlank()) {
            throw new IllegalArgumentException("Please select a reason before continuing.");
        }

        task.setStatus(TaskStatus.MISSED);
        task.setCompletedAt(null);
        task.setCompletedDate(null);
        task.setCompletedTime(null);

        TaskAccountability accountability = TaskAccountability.builder()
                .task(task)
                .reason(request.getReason().trim())
                .additionalNote(request.getAdditionalNote() != null ? request.getAdditionalNote().trim() : null)
                .recordedAt(LocalDateTime.now())
                .build();

        taskAccountabilityRepository.save(accountability);
        task.addAccountability(accountability);

        Task saved = taskRepository.save(task);
        log.info("Marked task id={} as MISSED. Reason: {}", taskId, request.getReason());

        recalculateProgress(task.getLearningDay());
        return TaskResponse.from(saved);
    }

    // ── GET TASK ACCOUNTABILITY ──────────────────────────────────────────────

    @Transactional(readOnly = true)
    public TaskAccountabilityResponse getTaskAccountability(Long taskId) {
        verifyTaskExists(taskId);
        return taskAccountabilityRepository.findTopByTaskIdOrderByRecordedAtDesc(taskId)
                .map(TaskAccountabilityResponse::from)
                .orElse(null);
    }

    // ── PROGRESS & STATUS RECALCULATION ──────────────────────────────────────

    public void recalculateProgress(LearningDay day) {
        if (day == null) return;

        long dayTotalTasks = taskRepository.countByLearningDayId(day.getId());
        long dayCompletedTasks = taskRepository.countByLearningDayIdAndStatus(day.getId(), TaskStatus.COMPLETED);

        int dayProgress = 0;
        if (dayTotalTasks > 0) {
            dayProgress = (int) Math.round(((double) dayCompletedTasks / dayTotalTasks) * 100.0);
        }

        day.setProgressPercentage(dayProgress);

        // Determine effective day status
        LocalDate today = LocalDate.now();
        if (dayTotalTasks > 0 && dayCompletedTasks == dayTotalTasks) {
            day.setStatus(DayStatus.COMPLETED);
        } else if (dayCompletedTasks > 0) {
            day.setStatus(DayStatus.IN_PROGRESS);
        } else if (day.getPlannedDate().isEqual(today)) {
            day.setStatus(DayStatus.TODAY);
        } else if (day.getPlannedDate().isBefore(today)) {
            day.setStatus(DayStatus.MISSED);
        } else {
            day.setStatus(DayStatus.UPCOMING);
        }

        learningDayRepository.save(day);

        // Update Course-level progress
        Course course = day.getCourse();
        if (course != null) {
            long courseTotalTasks = taskRepository.countByLearningDay_Course_Id(course.getId());
            long courseCompletedTasks = taskRepository.countByLearningDay_Course_IdAndStatus(course.getId(), TaskStatus.COMPLETED);

            int courseProgress = 0;
            if (courseTotalTasks > 0) {
                courseProgress = (int) Math.round(((double) courseCompletedTasks / courseTotalTasks) * 100.0);
            }

            // Count completed days in course
            List<LearningDay> allCourseDays = learningDayRepository.findByCourseIdOrderByDayNumberAsc(course.getId());
            int completedDaysCount = (int) allCourseDays.stream()
                    .filter(d -> d.getStatus() == DayStatus.COMPLETED)
                    .count();

            course.setProgress(courseProgress);
            course.setCompletedDays(completedDaysCount);

            if (courseProgress == 100 && course.getStatus() != CourseStatus.ARCHIVED) {
                course.setStatus(CourseStatus.COMPLETED);
            }

            courseRepository.save(course);
            log.info("Recalculated course id={} progress: {}%, completed days: {}", course.getId(), courseProgress, completedDaysCount);
        }
    }

    private Task findTaskOrThrow(Long taskId) {
        return taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));
    }

    private LearningDay findDayOrThrow(Long dayId) {
        return learningDayRepository.findById(dayId)
                .orElseThrow(() -> new ResourceNotFoundException("LearningDay not found with id: " + dayId));
    }

    private void verifyDayExists(Long dayId) {
        if (!learningDayRepository.existsById(dayId)) {
            throw new ResourceNotFoundException("LearningDay not found with id: " + dayId);
        }
    }

    private void verifyTaskExists(Long taskId) {
        if (!taskRepository.existsById(taskId)) {
            throw new ResourceNotFoundException("Task not found with id: " + taskId);
        }
    }
}
