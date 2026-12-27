package com.mydaily.dto.auth;

import com.mydaily.entity.enums.TaskView;
import com.mydaily.entity.enums.ThemeMode;
import com.mydaily.entity.enums.WeekStartDay;

import java.time.Instant;

public record UserPreferenceDto(
        ThemeMode theme,
        WeekStartDay weekStartsOn,
        TaskView defaultTaskView,
        Instant updatedAt
) {}
