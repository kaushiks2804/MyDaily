package com.mydaily.dto.checklist;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ChecklistColumnDto(
        UUID id,
        String label,
        LocalDate columnDate,
        int sortOrder,
        long checkedCount,
        long failedCount,
        long totalCount,
        double completionPercentage,
        int dayTrophyScore,
        Instant updatedAt
) {}
