package com.learningplanner.service;

import com.learningplanner.dto.DashboardSummaryResponse;
import com.learningplanner.dto.LearningDayResponse;
import com.learningplanner.dto.TaskResponse;
import com.learningplanner.entity.*;
import com.learningplanner.repository.CourseRepository;
import com.learningplanner.repository.LearningDayRepository;
import com.learningplanner.repository.LeaveRecordRepository;
import com.learningplanner.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class DashboardService {

    private final CourseRepository courseRepository;
    private final LearningDayRepository learningDayRepository;
    private final TaskRepository taskRepository;
    private final LeaveRecordRepository leaveRecordRepository;

    public DashboardSummaryResponse getDashboardSummary() {
        LocalDate today = LocalDate.now();

        // 1. Overall Task & Day Counts
        long totalTasks = taskRepository.count();
        long completedTasks = taskRepository.countByStatus(TaskStatus.COMPLETED);
        long missedTasks = taskRepository.countByStatus(TaskStatus.MISSED);
        long pendingTasks = taskRepository.countByStatus(TaskStatus.PENDING) + taskRepository.countByStatus(TaskStatus.IN_PROGRESS);

        int overallProgress = 0;
        if (totalTasks > 0) {
            overallProgress = (int) Math.round(((double) completedTasks / totalTasks) * 100.0);
        }

        // 2. Today's Learning Days
        List<LearningDay> todayDaysList = learningDayRepository.findByPlannedDate(today);
        List<LearningDayResponse> todayLearningDayResponses = todayDaysList.stream()
                .map(d -> LearningDayResponse.from(d, today))
                .toList();

        int todayDaysCount = todayDaysList.size();
        int todayCompletedDaysCount = (int) todayDaysList.stream()
                .filter(d -> d.getStatus() == DayStatus.COMPLETED)
                .count();

        // Overall Day Progress across all courses
        List<LearningDay> allDays = learningDayRepository.findAll();
        int totalDaysCount = allDays.size();
        int totalCompletedDays = (int) allDays.stream().filter(d -> d.getStatus() == DayStatus.COMPLETED).count();
        int overallDayProgress = totalDaysCount > 0
                ? (int) Math.round(((double) totalCompletedDays / totalDaysCount) * 100.0)
                : 0;

        // Check if today is a Leave Day
        List<LeaveRecord> activeLeaves = leaveRecordRepository.findByStartDateLessThanEqualAndEndDateGreaterThanEqual(today, today);
        boolean isLeaveDay = !activeLeaves.isEmpty();
        String leaveReason = isLeaveDay ? activeLeaves.get(0).getReason() : null;

        // 3. Today's Tasks
        List<Task> todayTasksList = taskRepository.findByLearningDay_PlannedDateOrderByLearningDay_DayNumberAsc(today);
        List<TaskResponse> todayTaskResponses = todayTasksList.stream()
                .map(TaskResponse::from)
                .toList();

        // 4. Real Course Progress List
        List<Course> activeCourses = courseRepository.findByStatusNotOrderByCreatedAtDesc(CourseStatus.ARCHIVED);
        List<DashboardSummaryResponse.CourseProgressDto> courseProgressDtos = activeCourses.stream()
                .map(c -> DashboardSummaryResponse.CourseProgressDto.builder()
                        .id(c.getId())
                        .name(c.getName())
                        .progress(c.getProgress() != null ? c.getProgress() : 0)
                        .totalDays(c.getDuration() != null ? c.getDuration() : 30)
                        .completedDays(c.getCompletedDays() != null ? c.getCompletedDays() : 0)
                        .category(resolveCourseCategory(c.getName()))
                        .status(c.getStatus().name())
                        .build())
                .toList();

        // 5. Weekly Learning Summary (Last 7 Days)
        LocalDate weekStart = today.minusDays(6);
        List<Task> weekCompletedTasks = taskRepository.findByCompletedDateBetween(weekStart, today);

        Map<LocalDate, Integer> dayMinutesMap = new HashMap<>();
        for (Task t : weekCompletedTasks) {
            if (t.getCompletedDate() != null) {
                int duration = t.getEstimatedDurationMinutes() != null ? t.getEstimatedDurationMinutes() : 30;
                dayMinutesMap.merge(t.getCompletedDate(), duration, Integer::sum);
            }
        }

        List<DashboardSummaryResponse.WeeklyDaySummaryDto> weeklySummary = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            String dayName = d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            int minutes = dayMinutesMap.getOrDefault(d, 0);
            weeklySummary.add(DashboardSummaryResponse.WeeklyDaySummaryDto.builder()
                    .day(dayName)
                    .minutes(minutes)
                    .isToday(d.isEqual(today))
                    .build());
        }

        // 6. Calculate streak (consecutive past days with >= 1 completed task)
        int streak = 0;
        LocalDate checkDate = today;
        if (dayMinutesMap.getOrDefault(today, 0) > 0) {
            streak++;
            checkDate = today.minusDays(1);
        } else {
            checkDate = today.minusDays(1);
        }

        while (checkDate.isAfter(today.minusDays(30))) {
            List<Task> dayDone = taskRepository.findByCompletedDateBetween(checkDate, checkDate);
            if (!dayDone.isEmpty()) {
                streak++;
                checkDate = checkDate.minusDays(1);
            } else {
                break;
            }
        }

        return DashboardSummaryResponse.builder()
                .userName("Learner")
                .overallProgress(overallProgress)
                .overallDayProgress(overallDayProgress)
                .streak(streak)
                .isLeaveDay(isLeaveDay)
                .leaveReason(leaveReason)
                .todayDaysCount(todayDaysCount)
                .todayCompletedDaysCount(todayCompletedDaysCount)
                .todayLearningDays(todayLearningDayResponses)
                .completedTasksCount((int) completedTasks)
                .pendingTasksCount((int) pendingTasks)
                .todayTasksCount(todayTasksList.size())
                .missedTasksCount((int) missedTasks)
                .todayTasks(todayTaskResponses)
                .courses(courseProgressDtos)
                .weeklySummary(weeklySummary)
                .build();
    }

    private String resolveCourseCategory(String courseName) {
        if (courseName == null) return "General";
        String lower = courseName.toLowerCase();
        if (lower.contains("python") || lower.contains("code") || lower.contains("java")) return "Coding";
        if (lower.contains("sql") || lower.contains("db")) return "SQL";
        if (lower.contains("aptitude") || lower.contains("math")) return "Aptitude";
        return "General";
    }
}
