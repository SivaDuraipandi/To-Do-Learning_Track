package com.learningplanner.service;

import com.learningplanner.dto.AnalyticsOverviewResponse;
import com.learningplanner.entity.*;
import com.learningplanner.repository.CourseRepository;
import com.learningplanner.repository.LearningDayRepository;
import com.learningplanner.repository.TaskAccountabilityRepository;
import com.learningplanner.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;

/**
 * AnalyticsService — aggregates all performance metrics, streaks, category analytics, and accountability reasons.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AnalyticsService {

    private final CourseRepository courseRepository;
    private final LearningDayRepository learningDayRepository;
    private final TaskRepository taskRepository;
    private final TaskAccountabilityRepository taskAccountabilityRepository;

    private static final String[] CATEGORY_PALETTE = {
            "#6366f1", "#22c55e", "#38bdf8", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6"
    };

    /**
     * Get comprehensive analytics overview.
     *
     * @param timeframe optional "this_week", "last_week", "this_month", "last_month", "all"
     * @param courseId  optional course ID filter
     */
    public AnalyticsOverviewResponse getAnalyticsOverview(String timeframe, Long courseId) {
        LocalDate today = LocalDate.now();

        // 1. Fetch relevant courses
        List<Course> allCourses = courseRepository.findAllByOrderByCreatedAtDesc();
        List<Course> activeCoursesList = allCourses.stream()
                .filter(c -> c.getStatus() == CourseStatus.ACTIVE)
                .toList();
        List<Course> completedCoursesList = allCourses.stream()
                .filter(c -> c.getStatus() == CourseStatus.COMPLETED)
                .toList();

        // 2. Fetch tasks (filtered by course if specified)
        List<Task> tasks = courseId != null
                ? taskRepository.findByLearningDay_Course_Id(courseId)
                : taskRepository.findAll();

        int totalTasks = tasks.size();
        int completedTasks = 0;
        int missedTasks = 0;
        int pendingTasks = 0;
        int totalMinutesPlanned = 0;
        int totalMinutesCompleted = 0;

        Map<LocalDate, Integer> dayCompletedMinutesMap = new HashMap<>();
        Map<LocalDate, Integer> dayCompletedTasksMap = new HashMap<>();

        for (Task t : tasks) {
            int dur = t.getEstimatedDurationMinutes() != null ? t.getEstimatedDurationMinutes() : 30;
            totalMinutesPlanned += dur;

            if (t.getStatus() == TaskStatus.COMPLETED) {
                completedTasks++;
                totalMinutesCompleted += dur;

                LocalDate cDate = t.getCompletedDate() != null
                        ? t.getCompletedDate()
                        : (t.getCompletedAt() != null ? t.getCompletedAt().toLocalDate() : today);

                dayCompletedMinutesMap.merge(cDate, dur, Integer::sum);
                dayCompletedTasksMap.merge(cDate, 1, Integer::sum);
            } else if (t.getStatus() == TaskStatus.MISSED) {
                missedTasks++;
            } else {
                pendingTasks++;
            }
        }

        int overallCompletionRate = totalTasks > 0
                ? (int) Math.round(((double) completedTasks / totalTasks) * 100.0)
                : 0;

        List<LearningDay> relevantDays = courseId != null
                ? learningDayRepository.findByCourseIdOrderByDayNumberAsc(courseId)
                : learningDayRepository.findAll();
        int totalDaysCount = relevantDays.size();
        int completedDaysCount = (int) relevantDays.stream()
                .filter(d -> d.getStatus() == DayStatus.COMPLETED)
                .count();
        int dayCompletionRate = totalDaysCount > 0
                ? (int) Math.round(((double) completedDaysCount / totalDaysCount) * 100.0)
                : 0;

        // 3. Streak Calculations
        int[] streaks = calculateStreaks(dayCompletedTasksMap, today);
        int currentStreak = streaks[0];
        int longestStreak = streaks[1];

        List<Boolean> recent28Days = new ArrayList<>();
        for (int i = 27; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            recent28Days.add(dayCompletedTasksMap.getOrDefault(d, 0) > 0);
        }

        // 4. Category Breakdown
        List<AnalyticsOverviewResponse.CategoryAnalyticsDto> categoryBreakdown = computeCategoryBreakdown(tasks);

        // 5. Accountability Reason Analysis
        AnalyticsOverviewResponse.ReasonAnalysisDto reasonAnalysis = computeReasonAnalysis(courseId);

        // 6. Timeframe Insights
        AnalyticsOverviewResponse.TimeframeAnalyticsDto timeframeData = computeTimeframeData(timeframe, today, tasks, dayCompletedMinutesMap, dayCompletedTasksMap);

        // 7. Course summaries
        List<AnalyticsOverviewResponse.CourseAnalyticsSummaryDto> courseSummaries = computeCourseSummaries(allCourses);

        return AnalyticsOverviewResponse.builder()
                .overallCompletionRate(overallCompletionRate)
                .totalCourses(allCourses.size())
                .activeCourses(activeCoursesList.size())
                .completedCourses(completedCoursesList.size())
                .totalTasks(totalTasks)
                .completedTasks(completedTasks)
                .missedTasks(missedTasks)
                .pendingTasks(pendingTasks)
                .totalDays(totalDaysCount)
                .completedDays(completedDaysCount)
                .dayCompletionRate(dayCompletionRate)
                .totalMinutesPlanned(totalMinutesPlanned)
                .totalMinutesCompleted(totalMinutesCompleted)
                .currentStreak(currentStreak)
                .longestStreak(longestStreak)
                .recent28DaysStreak(recent28Days)
                .categoryBreakdown(categoryBreakdown)
                .reasonAnalysis(reasonAnalysis)
                .timeframeData(timeframeData)
                .courses(courseSummaries)
                .build();
    }

    /**
     * Timezone-safe Streak Algorithm:
     * Returns [currentStreak, longestStreak].
     */
    private int[] calculateStreaks(Map<LocalDate, Integer> dayCompletedTasksMap, LocalDate today) {
        if (dayCompletedTasksMap.isEmpty()) {
            return new int[]{0, 0};
        }

        // Distinct dates with completed tasks, sorted ascending
        List<LocalDate> activeDates = dayCompletedTasksMap.keySet().stream()
                .filter(d -> !d.isAfter(today) && dayCompletedTasksMap.getOrDefault(d, 0) > 0)
                .sorted()
                .toList();

        if (activeDates.isEmpty()) {
            return new int[]{0, 0};
        }

        // 1. Longest Streak
        int longest = 1;
        int currentRun = 1;
        for (int i = 1; i < activeDates.size(); i++) {
            LocalDate prev = activeDates.get(i - 1);
            LocalDate curr = activeDates.get(i);
            if (prev.plusDays(1).isEqual(curr)) {
                currentRun++;
                if (currentRun > longest) {
                    longest = currentRun;
                }
            } else {
                currentRun = 1;
            }
        }

        // 2. Current Streak
        int current = 0;
        LocalDate check = today;
        if (dayCompletedTasksMap.getOrDefault(today, 0) > 0) {
            current++;
            check = today.minusDays(1);
        } else {
            check = today.minusDays(1);
        }

        while (dayCompletedTasksMap.getOrDefault(check, 0) > 0) {
            current++;
            check = check.minusDays(1);
        }

        if (current > longest) {
            longest = current;
        }

        return new int[]{current, longest};
    }

    /**
     * Compute Category Analytics
     */
    private List<AnalyticsOverviewResponse.CategoryAnalyticsDto> computeCategoryBreakdown(List<Task> tasks) {
        Map<String, int[]> catMap = new LinkedHashMap<>(); // [completed, total, minutes]

        for (Task t : tasks) {
            String cat = (t.getLearningDay() != null && t.getLearningDay().getCategory() != null && !t.getLearningDay().getCategory().isBlank())
                    ? t.getLearningDay().getCategory().trim()
                    : "General";

            int dur = t.getEstimatedDurationMinutes() != null ? t.getEstimatedDurationMinutes() : 30;
            int[] arr = catMap.computeIfAbsent(cat, k -> new int[3]);
            arr[1]++; // total tasks
            arr[2] += dur; // total minutes

            if (t.getStatus() == TaskStatus.COMPLETED) {
                arr[0]++; // completed tasks
            }
        }

        List<AnalyticsOverviewResponse.CategoryAnalyticsDto> result = new ArrayList<>();
        int colorIdx = 0;
        for (Map.Entry<String, int[]> entry : catMap.entrySet()) {
            int done = entry.getValue()[0];
            int total = entry.getValue()[1];
            int mins = entry.getValue()[2];
            int pct = total > 0 ? (int) Math.round(((double) done / total) * 100.0) : 0;

            result.add(AnalyticsOverviewResponse.CategoryAnalyticsDto.builder()
                    .category(entry.getKey())
                    .completedTasks(done)
                    .totalTasks(total)
                    .completionPercentage(pct)
                    .totalMinutes(mins)
                    .color(CATEGORY_PALETTE[colorIdx % CATEGORY_PALETTE.length])
                    .build());
            colorIdx++;
        }

        return result;
    }

    /**
     * Compute Accountability Reasons Analysis
     */
    private AnalyticsOverviewResponse.ReasonAnalysisDto computeReasonAnalysis(Long courseId) {
        List<TaskAccountability> all = taskAccountabilityRepository.findAll();

        if (courseId != null) {
            all = all.stream()
                    .filter(a -> a.getTask() != null && a.getTask().getLearningDay() != null
                            && a.getTask().getLearningDay().getCourse() != null
                            && a.getTask().getLearningDay().getCourse().getId().equals(courseId))
                    .toList();
        }

        int totalMissed = all.size();
        if (totalMissed == 0) {
            return AnalyticsOverviewResponse.ReasonAnalysisDto.builder()
                    .mostCommonReason("None")
                    .mostCommonCount(0)
                    .insightText("No missed tasks recorded! Great consistency.")
                    .totalMissedLogged(0)
                    .reasons(Collections.emptyList())
                    .build();
        }

        Map<String, Integer> countMap = new HashMap<>();
        for (TaskAccountability a : all) {
            String r = a.getReason() != null ? a.getReason().trim() : "Other";
            countMap.merge(r, 1, Integer::sum);
        }

        // Sort descending by frequency
        List<Map.Entry<String, Integer>> sorted = countMap.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .toList();

        Map.Entry<String, Integer> top = sorted.get(0);
        String topReason = top.getKey();
        int topCount = top.getValue();
        int topPct = (int) Math.round(((double) topCount / totalMissed) * 100.0);

        String insightText = String.format("Your most common reason for missed tasks is \"%s\" (%d times, %d%% of missed tasks).",
                topReason, topCount, topPct);

        List<AnalyticsOverviewResponse.ReasonCountDto> list = sorted.stream()
                .map(e -> AnalyticsOverviewResponse.ReasonCountDto.builder()
                        .reason(e.getKey())
                        .count(e.getValue())
                        .percentage((int) Math.round(((double) e.getValue() / totalMissed) * 100.0))
                        .build())
                .toList();

        return AnalyticsOverviewResponse.ReasonAnalysisDto.builder()
                .mostCommonReason(topReason)
                .mostCommonCount(topCount)
                .insightText(insightText)
                .totalMissedLogged(totalMissed)
                .reasons(list)
                .build();
    }

    /**
     * Compute Timeframe Activity
     */
    private AnalyticsOverviewResponse.TimeframeAnalyticsDto computeTimeframeData(
            String tfParam,
            LocalDate today,
            List<Task> tasks,
            Map<LocalDate, Integer> dayCompletedMinutesMap,
            Map<LocalDate, Integer> dayCompletedTasksMap) {

        String tf = (tfParam != null && !tfParam.isBlank()) ? tfParam.toLowerCase() : "this_week";

        LocalDate start;
        LocalDate end;
        String label;

        switch (tf) {
            case "last_week":
                start = today.minusWeeks(1).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                end = start.plusDays(6);
                label = "Last Week";
                break;
            case "this_month":
                start = today.withDayOfMonth(1);
                end = today.withDayOfMonth(today.lengthOfMonth());
                label = "This Month";
                break;
            case "last_month":
                YearMonth prevYm = YearMonth.from(today).minusMonths(1);
                start = prevYm.atDay(1);
                end = prevYm.atEndOfMonth();
                label = "Last Month";
                break;
            case "all":
                start = today.minusDays(29);
                end = today;
                label = "Last 30 Days";
                break;
            case "this_week":
            default:
                start = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                end = start.plusDays(6);
                label = "This Week";
                break;
        }

        // Filter tasks in timeframe
        int planned = 0;
        int completed = 0;
        int missed = 0;
        int minutesDone = 0;

        for (Task t : tasks) {
            LearningDay d = t.getLearningDay();
            LocalDate pDate = d != null ? d.getPlannedDate() : null;
            if (pDate != null && !pDate.isBefore(start) && !pDate.isAfter(end)) {
                planned++;
                if (t.getStatus() == TaskStatus.COMPLETED) {
                    completed++;
                    minutesDone += t.getEstimatedDurationMinutes() != null ? t.getEstimatedDurationMinutes() : 30;
                } else if (t.getStatus() == TaskStatus.MISSED) {
                    missed++;
                }
            }
        }

        int rate = planned > 0 ? (int) Math.round(((double) completed / planned) * 100.0) : 0;

        // Generate day bars
        List<AnalyticsOverviewResponse.DayActivityBarDto> dayBars = new ArrayList<>();
        LocalDate curr = start;
        while (!curr.isAfter(end)) {
            String dayName = curr.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            int mins = dayCompletedMinutesMap.getOrDefault(curr, 0);
            int doneTasks = dayCompletedTasksMap.getOrDefault(curr, 0);

            dayBars.add(AnalyticsOverviewResponse.DayActivityBarDto.builder()
                    .dayLabel(dayName)
                    .date(curr.toString())
                    .minutes(mins)
                    .completedTasks(doneTasks)
                    .isToday(curr.isEqual(today))
                    .build());

            curr = curr.plusDays(1);
        }

        return AnalyticsOverviewResponse.TimeframeAnalyticsDto.builder()
                .timeframe(tf)
                .label(label)
                .tasksPlanned(planned)
                .tasksCompleted(completed)
                .tasksMissed(missed)
                .completionRate(rate)
                .minutesCompleted(minutesDone)
                .dayBars(dayBars)
                .build();
    }

    /**
     * Compute Course Summaries
     */
    private List<AnalyticsOverviewResponse.CourseAnalyticsSummaryDto> computeCourseSummaries(List<Course> allCourses) {
        return allCourses.stream()
                .map(c -> {
                    int prog = c.getProgress() != null ? c.getProgress() : 0;
                    int dur = c.getDuration() != null ? c.getDuration() : 30;
                    int doneDays = c.getCompletedDays() != null ? c.getCompletedDays() : 0;

                    return AnalyticsOverviewResponse.CourseAnalyticsSummaryDto.builder()
                            .id(c.getId())
                            .name(c.getName())
                            .progress(prog)
                            .completedDays(doneDays)
                            .totalDays(dur)
                            .status(c.getStatus().name())
                            .build();
                })
                .toList();
    }
}
