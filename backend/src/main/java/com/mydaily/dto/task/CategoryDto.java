package com.mydaily.dto.task;

import java.time.Instant;
import java.util.UUID;

public record CategoryDto(
        UUID id,
        String name,
        String color,
        Instant createdAt
) {}
