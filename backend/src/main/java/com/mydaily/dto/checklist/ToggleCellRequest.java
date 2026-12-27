package com.mydaily.dto.checklist;

import com.mydaily.entity.enums.ChecklistCellState;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record ToggleCellRequest(
        @NotNull(message = "Row ID is required.")
        UUID rowId,

        @NotNull(message = "Column ID is required.")
        UUID columnId,

        Boolean checked,

        ChecklistCellState state
) {
    public ChecklistCellState resolveTargetState() {
        if (state != null) {
            return state;
        }
        return Boolean.TRUE.equals(checked) ? ChecklistCellState.DONE : ChecklistCellState.EMPTY;
    }
}
