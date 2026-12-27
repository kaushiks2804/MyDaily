package com.mydaily.dto.checklist;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ChecklistRowRequest(
        @NotBlank(message = "Row name is required.")
        @Size(max = 120, message = "Row name must be at most 120 characters.")
        String label,
        Integer sortOrder
) {}
