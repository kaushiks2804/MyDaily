package com.mydaily.dto.checklist;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ChecklistColumnRequest(
        @NotBlank(message = "Column name is required.")
        @Size(max = 60, message = "Column name must be at most 60 characters.")
        String label,
        LocalDate columnDate,
        Integer sortOrder
) {}
