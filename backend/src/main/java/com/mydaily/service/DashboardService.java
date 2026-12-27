package com.mydaily.service;

import com.mydaily.dto.dashboard.DashboardSummaryDto;
import com.mydaily.dto.dashboard.TodayChecklistProgressDto;
import com.mydaily.dto.task.TaskDto;
import com.mydaily.entity.Checklist;
import com.mydaily.entity.ChecklistColumn;
import com.mydaily.entity.Task;
import com.mydaily.entity.enums.TaskStatus;
import com.mydaily.mapper.TaskMapper;
import com.mydaily.repository.ChecklistCellRepository;
import com.mydaily.repository.ChecklistColumnRepository;
import com.mydaily.repository.ChecklistRepository;
import com.mydaily.repository.ChecklistRowRepository;
import com.mydaily.repository.TaskRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class DashboardService {

    private final TaskRepository taskRepository;
    private final ChecklistRepository checklistRepository;
    private final ChecklistRowRepository rowRepository;
    private final ChecklistColumnRepository columnRepository;
    private final ChecklistCellRepository cellRepository;
    private final TaskMapper taskMapper;

    public DashboardService(
            TaskRepository taskRepository,
            ChecklistRepository checklistRepository,
            ChecklistRowRepository rowRepository,
            ChecklistColumnRepository columnRepository,
            ChecklistCellRepository cellRepository,
            TaskMapper taskMapper
    ) {
        this.taskRepository = taskRepository;
        this.checklistRepository = checklistRepository;
        this.rowRepository = rowRepository;
        this.columnRepository = columnRepository;
        this.cellRepository = cellRepository;
        this.taskMapper = taskMapper;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary(UUID userId, LocalDate todayParam) {
        LocalDate today = todayParam != null ? todayParam : LocalDate.now();

        long totalToday = taskRepository.countTodayTotal(userId, today);
        long completedToday = taskRepository.countTodayCompleted(userId, today);
        long pendingToday = taskRepository.countTodayPending(userId, today);
        long overdueCount = taskRepository.countOverdue(userId, today);

        List<TaskDto> todayTasks = taskRepository.findByUserIdAndDueDate(userId, today)
                .stream()
                .map(t -> taskMapper.toTaskDto(t, today))
                .toList();

        List<TaskDto> upcoming = taskRepository.findUpcomingDeadlines(userId, today.plusDays(1), today.plusDays(14))
                .stream()
                .limit(8)
                .map(t -> taskMapper.toTaskDto(t, today))
                .toList();

        List<Task> overdueRaw = taskRepository.findByUserIdAndDueDateBetween(userId, today.minusYears(2), today.minusDays(1))
                .stream()
                .filter(t -> t.getStatus() != TaskStatus.COMPLETED)
                .limit(8)
                .toList();
        List<TaskDto> overdueList = overdueRaw.stream()
                .map(t -> taskMapper.toTaskDto(t, today))
                .toList();

        // Active checklist progress for today
        List<Checklist> activeChecklists = checklistRepository.findByUserIdAndArchivedOrderByUpdatedAtDesc(userId, false);
        List<TodayChecklistProgressDto> todayChecklists = new ArrayList<>();
        long totalCheckedToday = 0;
        long totalExpectedToday = 0;

        for (Checklist c : activeChecklists) {
            List<ChecklistColumn> todayCols = columnRepository.findByChecklistIdAndColumnDate(c.getId(), today);
            if (!todayCols.isEmpty()) {
                long rowCount = rowRepository.countByChecklistId(c.getId());
                long expected = rowCount * todayCols.size();
                List<UUID> colIds = todayCols.stream().map(ChecklistColumn::getId).toList();
                long checked = expected > 0 ? cellRepository.countCheckedByColumnIds(colIds) : 0;

                totalCheckedToday += checked;
                totalExpectedToday += expected;

                todayChecklists.add(new TodayChecklistProgressDto(
                        c.getId(),
                        c.getTitle(),
                        c.getCategory(),
                        checked,
                        expected,
                        percentage(checked, expected)
                ));
            }
        }

        return new DashboardSummaryDto(
                today,
                totalToday,
                completedToday,
                pendingToday,
                overdueCount,
                percentage(completedToday, totalToday),
                activeChecklists.size(),
                totalCheckedToday,
                totalExpectedToday,
                percentage(totalCheckedToday, totalExpectedToday),
                todayChecklists,
                todayTasks,
                upcoming,
                overdueList
        );
    }

    private double percentage(long done, long total) {
        if (total <= 0) {
            return 0.0;
        }
        return Math.round((done * 1000.0) / total) / 10.0;
    }
}
