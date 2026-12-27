package com.mydaily.dto.checklist;

import com.mydaily.entity.enums.ChecklistColumnMode;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ChecklistSummaryDto(
        UUID id,
        String title,
        String description,
        String category,
        LocalDate startDate,
        LocalDate endDate,
        ChecklistColumnMode columnMode,
        boolean archived,
        Instant archivedAt,
        long rowCount,
        long columnCount,
        long totalBoxes,
        long checkedBoxes,
        double completionPercentage,
        Instant createdAt,
        Instant updatedAt
) {}
