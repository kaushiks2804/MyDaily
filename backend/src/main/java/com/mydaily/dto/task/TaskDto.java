package com.mydaily.dto.task;

import com.mydaily.entity.enums.RecurrenceType;
import com.mydaily.entity.enums.TaskPriority;
import com.mydaily.entity.enums.TaskStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public record TaskDto(
        UUID id,
        String title,
        String description,
        CategoryDto category,
        TaskPriority priority,
        TaskStatus status,
        LocalDate dueDate,
        LocalTime dueTime,
        RecurrenceType recurrenceType,
        int recurrenceInterval,
        Instant completedAt,
        int trophiesAwarded,
        List<SubtaskDto> subtasks,
        boolean overdue,
        Instant createdAt,
        Instant updatedAt
) {}
