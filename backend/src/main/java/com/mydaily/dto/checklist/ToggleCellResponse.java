package com.mydaily.dto.checklist;

import com.mydaily.dto.game.TrophyAwardResult;
import java.util.UUID;

public record ToggleCellResponse(
        UUID checklistId,
        ChecklistCellDto cell,
        long totalBoxes,
        long checkedBoxes,
        long failedBoxes,
        double completionPercentage,
        long rowCheckedCount,
        long rowFailedCount,
        double rowCompletionPercentage,
        long columnCheckedCount,
        long columnFailedCount,
        double columnCompletionPercentage,
        int columnDayScore,
        TrophyAwardResult trophyAward
) {}
