package com.mydaily.dto.checklist;

import java.time.Instant;
import java.util.UUID;

public record ChecklistRowDto(
        UUID id,
        String label,
        int sortOrder,
        long checkedCount,
        long failedCount,
        long totalCount,
        double completionPercentage,
        Instant updatedAt
) {}
