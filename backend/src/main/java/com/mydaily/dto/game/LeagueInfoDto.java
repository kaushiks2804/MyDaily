package com.mydaily.dto.game;

public record LeagueInfoDto(
        String id,
        String name,
        String tier,
        int minTrophies,
        Integer maxTrophies,
        String accentColor
) {}
