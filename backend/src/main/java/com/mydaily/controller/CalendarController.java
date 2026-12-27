package com.mydaily.controller;

import com.mydaily.dto.calendar.CalendarDayIndicatorDto;
import com.mydaily.dto.calendar.CalendarMonthDto;
import com.mydaily.dto.checklist.ChecklistSummaryDto;
import com.mydaily.dto.task.TaskDto;
import com.mydaily.entity.Checklist;
import com.mydaily.entity.Task;
import com.mydaily.entity.enums.TaskStatus;
import com.mydaily.exception.BadRequestException;
import com.mydaily.mapper.TaskMapper;
import com.mydaily.repository.*;
import com.mydaily.security.SecurityUtils;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

@RestController
@RequestMapping("/api/calendar")
public class CalendarController {

    private final TaskRepository taskRepository;
    private final ChecklistRepository checklistRepository;
    private final ChecklistRowRepository rowRepository;
    private final ChecklistColumnRepository columnRepository;
    private final ChecklistCellRepository cellRepository;
    private final TaskMapper taskMapper;

    public CalendarController(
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

    @GetMapping("/month")
    @Transactional(readOnly = true)
    public ResponseEntity<CalendarMonthDto> getMonth(
            @RequestParam int year,
            @RequestParam int month,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate today
    ) {
        if (month < 1 || month > 12 || year < 1970 || year > 2100) {
            throw new BadRequestException("Please select a valid month and year.");
        }
        UUID userId = SecurityUtils.currentUserId();
        LocalDate refToday = today != null ? today : LocalDate.now();
        YearMonth ym = YearMonth.of(year, month);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        List<Task> tasks = taskRepository.findByUserIdAndDueDateBetween(userId, start, end);
        Map<String, List<Task>> grouped = new HashMap<>();
        for (Task t : tasks) {
            if (t.getDueDate() != null) {
                grouped.computeIfAbsent(t.getDueDate().toString(), k -> new ArrayList<>()).add(t);
            }
        }

        Map<String, CalendarDayIndicatorDto> dayIndicators = new LinkedHashMap<>();
        for (Map.Entry<String, List<Task>> entry : grouped.entrySet()) {
            LocalDate date = LocalDate.parse(entry.getKey());
            int total = entry.getValue().size();
            int completed = (int) entry.getValue().stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
            int pending = total - completed;
            boolean hasOverdue = date.isBefore(refToday) && pending > 0;
            dayIndicators.put(entry.getKey(), new CalendarDayIndicatorDto(date, total, completed, pending, hasOverdue));
        }

        List<Checklist> overlapping = checklistRepository.findOverlappingRange(userId, start, end);
        List<ChecklistSummaryDto> checklistSummaries = overlapping.stream().map(c -> {
            long rc = rowRepository.countByChecklistId(c.getId());
            long cc = columnRepository.countByChecklistId(c.getId());
            long totalBoxes = rc * cc;
            long checked = cellRepository.countCheckedByChecklistId(c.getId());
            double pct = totalBoxes == 0 ? 0.0 : Math.round((checked * 1000.0) / totalBoxes) / 10.0;
            return new ChecklistSummaryDto(
                    c.getId(), c.getTitle(), c.getDescription(), c.getCategory(),
                    c.getStartDate(), c.getEndDate(), c.getColumnMode(),
                    c.isArchived(), c.getArchivedAt(), rc, cc, totalBoxes, checked, pct,
                    c.getCreatedAt(), c.getUpdatedAt()
            );
        }).toList();

        List<TaskDto> taskDtos = tasks.stream().map(t -> taskMapper.toTaskDto(t, refToday)).toList();

        return ResponseEntity.ok(new CalendarMonthDto(
                year, month, start, end, dayIndicators, checklistSummaries, taskDtos
        ));
    }
}
