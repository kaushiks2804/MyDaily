package com.mydaily.dto.dashboard;

import com.mydaily.dto.task.TaskDto;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record TodayChecklistProgressDto(
        UUID checklistId,
        String title,
        String category,
        long checkedToday,
        long totalToday,
        double completionPercentage
) {}
