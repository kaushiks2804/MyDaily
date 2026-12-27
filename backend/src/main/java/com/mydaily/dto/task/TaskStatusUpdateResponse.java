package com.mydaily.dto.task;

import com.mydaily.dto.game.TrophyAwardResult;

public record TaskStatusUpdateResponse(
        TaskDto task,
        TaskDto nextRecurringTask,
        TrophyAwardResult trophyAward
) {}
