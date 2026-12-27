package com.mydaily.dto.dashboard;

import com.mydaily.dto.task.TaskDto;

import java.time.LocalDate;
import java.util.List;

public record DashboardSummaryDto(
        LocalDate today,
        long totalTodayTasks,
        long completedTodayTasks,
        long pendingTodayTasks,
        long overdueTasks,
        double todayCompletionPercentage,
        long activeChecklistCount,
        long todayChecklistChecked,
        long todayChecklistTotal,
        double todayChecklistPercentage,
        List<TodayChecklistProgressDto> todayChecklists,
        List<TaskDto> todayTasks,
        List<TaskDto> upcomingDeadlines,
        List<TaskDto> overdueTaskList
) {}
