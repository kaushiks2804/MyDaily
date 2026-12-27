package com.mydaily.dto.task;

import java.time.Instant;
import java.util.UUID;

public record SubtaskDto(
        UUID id,
        String title,
        boolean completed,
        int sortOrder,
        Instant createdAt,
        Instant updatedAt
) {}
