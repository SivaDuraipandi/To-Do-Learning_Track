package com.learningplanner.service;

import com.learningplanner.dto.CalendarDateDetailResponse;
import com.learningplanner.dto.CalendarMonthResponse;
import com.learningplanner.dto.TaskResponse;
import com.learningplanner.entity.*;
import com.learningplanner.repository.LearningDayRepository;
import com.learningplanner.repository.LeaveRecordRepository;
import com.learningplanner.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

/**
 * CalendarService — aggregates daily learning statuses and detailed date breakdowns.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class CalendarService {

    private final LearningDayRepository learningDayRepository;
    private final TaskRepository taskRepository;
    private final LeaveRecordRepository leaveRecordRepository;

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    /**
     * Get monthly calendar aggregated status indicators.
     *
     * @param yearMonthStr optional "YYYY-MM" (e.g. "2026-08")
     */
    public CalendarMonthResponse getMonthCalendar(String yearMonthStr) {
        YearMonth ym;
        try {
            ym = (yearMonthStr != null && !yearMonthStr.isBlank())
                    ? YearMonth.parse(yearMonthStr.trim())
                    : YearMonth.now();
        } catch (Exception e) {
            ym = YearMonth.now();
        }

        LocalDate startDate = ym.atDay(1);
        LocalDate endDate = ym.atEndOfMonth();
        LocalDate today = LocalDate.now();

        List<LearningDay> monthDays = learningDayRepository.findByPlannedDateBetweenOrderByPlannedDateAsc(startDate, endDate);
        List<LeaveRecord> monthLeaves = leaveRecordRepository.findByStartDateLessThanEqualAndEndDateGreaterThanEqual(endDate, startDate);

        // Group learning days by date string
        Map<LocalDate, List<LearningDay>> daysByDate = new HashMap<>();
        for (LearningDay d : monthDays) {
            daysByDate.computeIfAbsent(d.getPlannedDate(), k -> new ArrayList<>()).add(d);
        }

        Map<String, CalendarMonthResponse.CalendarDaySummaryDto> daysMap = new HashMap<>();
        int completedCount = 0;
        int missedCount = 0;
        int upcomingCount = 0;
        int partialCount = 0;
        int totalMonthScheduledDays = 0;
        int totalMonthCompletedDays = 0;

        for (int dayNum = 1; dayNum <= ym.lengthOfMonth(); dayNum++) {
            LocalDate date = ym.atDay(dayNum);
            String dateKey = date.format(DATE_FORMATTER);

            List<LearningDay> scheduled = daysByDate.getOrDefault(date, Collections.emptyList());
            LeaveRecord activeLeave = monthLeaves.stream()
                    .filter(l -> !date.isBefore(l.getStartDate()) && !date.isAfter(l.getEndDate()))
                    .findFirst()
                    .orElse(null);

            int totalTasks = 0;
            int completedTasks = 0;
            int missedTasks = 0;
            int pendingTasks = 0;
            int dayScheduledCount = scheduled.size();
            int dayCompletedScheduledCount = 0;
            Set<String> courseNames = new LinkedHashSet<>();

            for (LearningDay ld : scheduled) {
                if (ld.getCourse() != null) {
                    courseNames.add(ld.getCourse().getName());
                }
                if (ld.getStatus() == DayStatus.COMPLETED) {
                    dayCompletedScheduledCount++;
                }
                List<Task> tasks = ld.getTasks();
                if (tasks != null && !tasks.isEmpty()) {
                    totalTasks += tasks.size();
                    for (Task t : tasks) {
                        if (t.getStatus() == TaskStatus.COMPLETED) {
                            completedTasks++;
                        } else if (t.getStatus() == TaskStatus.MISSED) {
                            missedTasks++;
                        } else {
                            pendingTasks++;
                        }
                    }
                } else {
                    // Fallback to day status if tasks not present
                    totalTasks += 1;
                    if (ld.getStatus() == DayStatus.COMPLETED) {
                        completedTasks += 1;
                    } else if (ld.getStatus() == DayStatus.MISSED) {
                        missedTasks += 1;
                    } else {
                        pendingTasks += 1;
                    }
                }
            }

            totalMonthScheduledDays += dayScheduledCount;
            totalMonthCompletedDays += dayCompletedScheduledCount;

            int progressPct = totalTasks > 0 ? (int) Math.round(((double) completedTasks / totalTasks) * 100.0) : 0;
            boolean isLeaveDay = activeLeave != null;

            String status = "NONE";
            if (totalTasks > 0) {
                if (completedTasks == totalTasks) {
                    status = "COMPLETED";
                    completedCount++;
                } else if (date.isEqual(today)) {
                    status = "TODAY";
                } else if (date.isBefore(today)) {
                    if (completedTasks > 0) {
                        status = "PARTIAL";
                        partialCount++;
                    } else {
                        status = "MISSED";
                        missedCount++;
                    }
                } else {
                    // date is in the future
                    if (completedTasks > 0) {
                        status = "PARTIAL";
                        partialCount++;
                    } else {
                        status = "UPCOMING";
                        upcomingCount++;
                    }
                }
            } else if (isLeaveDay) {
                status = "LEAVE";
            } else if (date.isEqual(today)) {
                status = "TODAY";
            }

            daysMap.put(dateKey, CalendarMonthResponse.CalendarDaySummaryDto.builder()
                    .date(dateKey)
                    .dayOfMonth(dayNum)
                    .status(status)
                    .totalTasks(totalTasks)
                    .completedTasks(completedTasks)
                    .missedTasks(missedTasks)
                    .pendingTasks(pendingTasks)
                    .progressPercentage(progressPct)
                    .totalScheduledDays(dayScheduledCount)
                    .completedScheduledDays(dayCompletedScheduledCount)
                    .isLeaveDay(isLeaveDay)
                    .leaveReason(activeLeave != null ? activeLeave.getReason() : null)
                    .courseNames(new ArrayList<>(courseNames))
                    .build());
        }

        return CalendarMonthResponse.builder()
                .yearMonth(ym.toString())
                .year(ym.getYear())
                .month(ym.getMonthValue())
                .todayDate(today)
                .totalCompletedDays(completedCount)
                .totalMissedDays(missedCount)
                .totalUpcomingDays(upcomingCount)
                .totalPartialDays(partialCount)
                .totalMonthScheduledDays(totalMonthScheduledDays)
                .totalMonthCompletedDays(totalMonthCompletedDays)
                .days(daysMap)
                .build();
    }

    /**
     * Get detailed breakdown for a single clicked date.
     */
    public CalendarDateDetailResponse getDateDetail(LocalDate date) {
        LocalDate today = LocalDate.now();
        List<LearningDay> scheduled = learningDayRepository.findByPlannedDate(date);
        List<LeaveRecord> activeLeaves = leaveRecordRepository.findByStartDateLessThanEqualAndEndDateGreaterThanEqual(date, date);
        LeaveRecord activeLeave = activeLeaves.isEmpty() ? null : activeLeaves.get(0);

        int totalTasks = 0;
        int completedTasks = 0;
        int missedTasks = 0;
        int pendingTasks = 0;
        int totalMinutesPlanned = 0;
        int totalMinutesCompleted = 0;
        int totalScheduledDays = scheduled.size();
        int completedScheduledDays = 0;

        List<CalendarDateDetailResponse.CalendarCourseDayDto> courseDays = new ArrayList<>();

        for (LearningDay ld : scheduled) {
            Course c = ld.getCourse();
            List<Task> tasks = ld.getTasks() != null ? ld.getTasks() : Collections.emptyList();

            int dayTotalTasks = tasks.size();
            int dayCompletedTasks = 0;
            boolean dayCompletedLate = false;
            if (ld.getStatus() == DayStatus.COMPLETED) {
                completedScheduledDays++;
            }

            List<TaskResponse> taskResponses = new ArrayList<>();
            for (Task t : tasks) {
                int dur = t.getEstimatedDurationMinutes() != null ? t.getEstimatedDurationMinutes() : 30;
                totalMinutesPlanned += dur;
                totalTasks++;

                if (t.getStatus() == TaskStatus.COMPLETED) {
                    completedTasks++;
                    dayCompletedTasks++;
                    totalMinutesCompleted += dur;
                } else if (t.getStatus() == TaskStatus.MISSED) {
                    missedTasks++;
                } else {
                    pendingTasks++;
                }

                TaskResponse tr = TaskResponse.from(t);
                if (tr.isCompletedLate()) {
                    dayCompletedLate = true;
                }
                taskResponses.add(tr);
            }

            courseDays.add(CalendarDateDetailResponse.CalendarCourseDayDto.builder()
                    .courseId(c != null ? c.getId() : null)
                    .courseName(c != null ? c.getName() : "General")
                    .learningDayId(ld.getId())
                    .dayNumber(ld.getDayNumber())
                    .topic(ld.getTopic())
                    .category(ld.getCategory() != null ? ld.getCategory() : "General")
                    .shortNotes(ld.getShortNotes())
                    .dayStatus(ld.getStatus() != null ? ld.getStatus().name() : "UPCOMING")
                    .completed(ld.getStatus() == DayStatus.COMPLETED)
                    .completedLate(dayCompletedLate)
                    .totalTasks(dayTotalTasks)
                    .completedTasks(dayCompletedTasks)
                    .tasks(taskResponses)
                    .build());
        }

        int progressPct = totalTasks > 0 ? (int) Math.round(((double) completedTasks / totalTasks) * 100.0) : 0;
        boolean isLeaveDay = activeLeave != null;

        String status = "EMPTY";
        if (totalTasks > 0) {
            if (completedTasks == totalTasks) {
                status = "COMPLETED";
            } else if (date.isEqual(today)) {
                status = "TODAY";
            } else if (date.isBefore(today)) {
                status = completedTasks > 0 ? "PARTIAL" : "MISSED";
            } else {
                status = completedTasks > 0 ? "PARTIAL" : "UPCOMING";
            }
        } else if (isLeaveDay) {
            status = "LEAVE";
        } else if (date.isEqual(today)) {
            status = "TODAY";
        }

        DateTimeFormatter humanFormat = DateTimeFormatter.ofPattern("EEEE, MMMM d, yyyy", Locale.ENGLISH);

        return CalendarDateDetailResponse.builder()
                .date(date)
                .formattedDate(date.format(humanFormat))
                .status(status)
                .totalTasks(totalTasks)
                .completedTasks(completedTasks)
                .missedTasks(missedTasks)
                .pendingTasks(pendingTasks)
                .progressPercentage(progressPct)
                .totalMinutesPlanned(totalMinutesPlanned)
                .totalMinutesCompleted(totalMinutesCompleted)
                .totalScheduledDays(totalScheduledDays)
                .completedScheduledDays(completedScheduledDays)
                .isLeaveDay(isLeaveDay)
                .leaveReason(activeLeave != null ? activeLeave.getReason() : null)
                .leaveStartDate(activeLeave != null ? activeLeave.getStartDate() : null)
                .leaveEndDate(activeLeave != null ? activeLeave.getEndDate() : null)
                .leaveRecordId(activeLeave != null ? activeLeave.getId() : null)
                .courseDays(courseDays)
                .build();
    }
}
