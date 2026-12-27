package com.mydaily.dto.game;

import com.mydaily.entity.enums.TrophySourceType;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record TrophyEventDto(
        UUID id,
        int delta,
        String reason,
        TrophySourceType sourceType,
        UUID sourceId,
        LocalDate sourceDate,
        Instant createdAt
) {}
