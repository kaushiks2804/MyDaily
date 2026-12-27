package com.mydaily.dto.checklist;

import com.mydaily.entity.enums.ChecklistCellState;
import java.time.Instant;
import java.util.UUID;

public record ChecklistCellDto(
        UUID rowId,
        UUID columnId,
        boolean checked,
        ChecklistCellState state,
        Instant checkedAt,
        Instant updatedAt
) {}
