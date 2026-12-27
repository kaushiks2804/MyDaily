package com.mydaily.dto.checklist;

import com.mydaily.entity.enums.ChecklistColumnMode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record CreateChecklistRequest(
        @NotBlank(message = "Checklist title is required.")
        @Size(max = 160, message = "Title must be at most 160 characters.")
        String title,

        @Size(max = 3000, message = "Description is too long.")
        String description,

        @Size(max = 60, message = "Category must be at most 60 characters.")
        String category,

        @NotNull(message = "Start date is required.")
        LocalDate startDate,

        @NotNull(message = "End date is required.")
        LocalDate endDate,

        @NotNull(message = "Column mode is required.")
        ChecklistColumnMode columnMode,

        @Size(max = 100, message = "Maximum 100 rows allowed per checklist.")
        List<@NotBlank(message = "Row name cannot be empty.") @Size(max = 120) String> rows,

        @Size(max = 366, message = "Maximum 366 columns allowed per checklist.")
        List<@NotBlank(message = "Column name cannot be empty.") @Size(max = 60) String> columns
) {}
