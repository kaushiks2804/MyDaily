package com.mydaily.dto.game;

import java.time.LocalDate;
import java.util.List;

public record GameProfileDto(
        int trophies,
        int totalEarned,
        int totalLost,
        int currentStreak,
        int bestStreak,
        LocalDate lastActiveDate,
        LeagueInfoDto currentLeague,
        LeagueInfoDto nextLeague,
        int trophiesToNextLeague,
        double leagueProgressPercentage,
        List<LeagueInfoDto> allLeagues,
        List<TrophyEventDto> recentEvents
) {}
