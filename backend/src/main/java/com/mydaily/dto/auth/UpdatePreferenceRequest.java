package com.mydaily.dto.auth;

import com.mydaily.entity.enums.TaskView;
import com.mydaily.entity.enums.ThemeMode;
import com.mydaily.entity.enums.WeekStartDay;

public record UpdatePreferenceRequest(
        ThemeMode theme,
        WeekStartDay weekStartsOn,
        TaskView defaultTaskView
) {}
