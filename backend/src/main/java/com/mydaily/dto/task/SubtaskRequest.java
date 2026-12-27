package com.mydaily.dto.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SubtaskRequest(
        @NotBlank(message = "Subtask title is required.")
        @Size(max = 200, message = "Subtask title must be at most 200 characters.")
        String title,
        Boolean completed,
        Integer sortOrder
) {}
