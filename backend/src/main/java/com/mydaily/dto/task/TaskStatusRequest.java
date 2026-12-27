package com.mydaily.dto.task;

import com.mydaily.entity.enums.TaskStatus;
import jakarta.validation.constraints.NotNull;

public record TaskStatusRequest(
        @NotNull(message = "Task status is required.")
        TaskStatus status
) {}
