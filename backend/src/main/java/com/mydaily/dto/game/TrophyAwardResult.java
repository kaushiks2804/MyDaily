package com.mydaily.dto.game;

public record TrophyAwardResult(
        int delta,
        String reason,
        int totalTrophies,
        int currentStreak,
        LeagueInfoDto currentLeague,
        boolean promoted,
        LeagueInfoDto previousLeague
) {}
