package com.mydaily.dto.calendar;

import com.mydaily.dto.checklist.ChecklistSummaryDto;
import com.mydaily.dto.task.TaskDto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record CalendarDayIndicatorDto(
        LocalDate date,
        int totalTasks,
        int completedTasks,
        int pendingTasks,
        boolean hasOverdue
) {}
