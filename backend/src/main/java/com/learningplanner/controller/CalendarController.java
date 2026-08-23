package com.learningplanner.controller;

import com.learningplanner.dto.CalendarDateDetailResponse;
import com.learningplanner.dto.CalendarMonthResponse;
import com.learningplanner.service.CalendarService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

/**
 * CalendarController — REST endpoints for monthly calendar status indicators and date details.
 */
@RestController
@RequestMapping("/api/calendar")
@RequiredArgsConstructor
public class CalendarController {

    private final CalendarService calendarService;

    @GetMapping
    public ResponseEntity<CalendarMonthResponse> getMonthCalendar(
            @RequestParam(required = false) String month) {

        return ResponseEntity.ok(calendarService.getMonthCalendar(month));
    }

    @GetMapping("/{date}")
    public ResponseEntity<CalendarDateDetailResponse> getDateDetail(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {

        return ResponseEntity.ok(calendarService.getDateDetail(date));
    }
}
