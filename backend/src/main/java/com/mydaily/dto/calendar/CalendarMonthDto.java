package com.mydaily.dto.calendar;

import com.mydaily.dto.checklist.ChecklistSummaryDto;
import com.mydaily.dto.task.TaskDto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record CalendarMonthDto(
        int year,
        int month,
        LocalDate startDate,
        LocalDate endDate,
        Map<String, CalendarDayIndicatorDto> days,
        List<ChecklistSummaryDto> overlappingChecklists,
        List<TaskDto> tasks
) {}
