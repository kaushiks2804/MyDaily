package com.mydaily.dto.checklist;

import com.mydaily.entity.enums.ChecklistColumnMode;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record ChecklistDetailDto(
        UUID id,
        String title,
        String description,
        String category,
        LocalDate startDate,
        LocalDate endDate,
        ChecklistColumnMode columnMode,
        boolean archived,
        Instant archivedAt,
        long totalBoxes,
        long checkedBoxes,
        long failedBoxes,
        double completionPercentage,
        int totalTrophiesFromChecklist,
        List<ChecklistRowDto> rows,
        List<ChecklistColumnDto> columns,
        List<ChecklistCellDto> cells,
        Instant createdAt,
        Instant updatedAt
) {}
