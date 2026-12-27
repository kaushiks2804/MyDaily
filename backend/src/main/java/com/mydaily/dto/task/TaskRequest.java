package com.mydaily.dto.task;

import com.mydaily.entity.enums.RecurrenceType;
import com.mydaily.entity.enums.TaskPriority;
import com.mydaily.entity.enums.TaskStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public record TaskRequest(
        @NotBlank(message = "Task title is required.")
        @Size(max = 200, message = "Task title must be at most 200 characters.")
        String title,

        @Size(max = 5000, message = "Description is too long.")
        String description,

        UUID categoryId,
        TaskPriority priority,
        TaskStatus status,
        LocalDate dueDate,
        LocalTime dueTime,
        RecurrenceType recurrenceType,

        @Min(value = 1, message = "Recurrence interval must be at least 1.")
        @Max(value = 365, message = "Recurrence interval must be at most 365.")
        Integer recurrenceInterval,

        @Valid
        List<SubtaskRequest> subtasks
) {}
