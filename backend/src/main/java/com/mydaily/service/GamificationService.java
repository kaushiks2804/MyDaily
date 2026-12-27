package com.mydaily.service;

import com.mydaily.dto.game.GameProfileDto;
import com.mydaily.dto.game.LeagueInfoDto;
import com.mydaily.dto.game.TrophyAwardResult;
import com.mydaily.dto.game.TrophyEventDto;
import com.mydaily.entity.*;
import com.mydaily.entity.enums.TaskPriority;
import com.mydaily.entity.enums.TrophySourceType;
import com.mydaily.exception.ResourceNotFoundException;
import com.mydaily.repository.ChecklistDayAwardRepository;
import com.mydaily.repository.TaskRepository;
import com.mydaily.repository.TrophyEventRepository;
import com.mydaily.repository.UserGameProfileRepository;
import com.mydaily.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Service
public class GamificationService {

    public static final List<LeagueInfoDto> LEAGUES = List.of(
            new LeagueInfoDto("STARTER", "Starter", "starter", 0, 99, "#6F8F63"),
            new LeagueInfoDto("BRONZE_1", "Bronze I", "bronze", 100, 199, "#B87333"),
            new LeagueInfoDto("BRONZE_2", "Bronze II", "bronze", 200, 299, "#C47D3B"),
            new LeagueInfoDto("BRONZE_3", "Bronze III", "bronze", 300, 399, "#D18A46"),
            new LeagueInfoDto("SILVER", "Silver", "silver", 400, 699, "#7F8F9F"),
            new LeagueInfoDto("GOLD", "Gold", "gold", 700, 999, "#D49A2A"),
            new LeagueInfoDto("PLATINUM", "Platinum", "platinum", 1000, 1499, "#4B8B96"),
            new LeagueInfoDto("DIAMOND", "Diamond", "diamond", 1500, 2199, "#6E6BB8"),
            new LeagueInfoDto("CHAMPION", "Champion", "champion", 2200, null, "#C85A4A")
    );

    private final UserGameProfileRepository profileRepository;
    private final TrophyEventRepository eventRepository;
    private final ChecklistDayAwardRepository dayAwardRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;

    public GamificationService(
            UserGameProfileRepository profileRepository,
            TrophyEventRepository eventRepository,
            ChecklistDayAwardRepository dayAwardRepository,
            TaskRepository taskRepository,
            UserRepository userRepository
    ) {
        this.profileRepository = profileRepository;
        this.eventRepository = eventRepository;
        this.dayAwardRepository = dayAwardRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public UserGameProfile getOrCreateProfile(UUID userId) {
        return profileRepository.findById(userId).orElseGet(() -> {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found."));
            UserGameProfile profile = new UserGameProfile();
            profile.setUser(user);
            profile.setTrophies(0);
            profile.setTotalEarned(0);
            profile.setTotalLost(0);
            profile.setCurrentStreak(0);
            profile.setBestStreak(0);
            return profileRepository.save(profile);
        });
    }

    /**
     * Authoritative trophy total derived directly from persisted tasks + checklist day awards.
     * Prevents any zero-floor drift when cycling cells between FAILED (-15) and EMPTY (0).
     */
    private int computeAuthoritativeTrophies(UUID userId) {
        int taskSum = taskRepository.sumTrophiesAwardedByUserId(userId);
        int checklistSum = dayAwardRepository.sumTrophiesAwardedByUserId(userId);
        return Math.max(0, taskSum + checklistSum);
    }

    @Transactional
    public GameProfileDto getGameProfileDto(UUID userId) {
        UserGameProfile profile = getOrCreateProfile(userId);
        int authoritative = computeAuthoritativeTrophies(userId);
        if (profile.getTrophies() != authoritative) {
            profile.setTrophies(authoritative);
            profileRepository.save(profile);
        }

        LeagueInfoDto current = resolveLeague(profile.getTrophies());
        LeagueInfoDto next = resolveNextLeague(current);
        int toNext = next == null ? 0 : Math.max(0, next.minTrophies() - profile.getTrophies());
        double progressPct = 100.0;
        if (next != null) {
            int span = Math.max(1, next.minTrophies() - current.minTrophies());
            int within = Math.max(0, profile.getTrophies() - current.minTrophies());
            progressPct = Math.min(100.0, Math.round((within * 1000.0) / span) / 10.0);
        }

        List<TrophyEventDto> events = eventRepository.findTop40ByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(e -> new TrophyEventDto(
                        e.getId(), e.getDelta(), e.getReason(), e.getSourceType(),
                        e.getSourceId(), e.getSourceDate(), e.getCreatedAt()
                ))
                .toList();

        return new GameProfileDto(
                profile.getTrophies(),
                profile.getTotalEarned(),
                profile.getTotalLost(),
                profile.getCurrentStreak(),
                profile.getBestStreak(),
                profile.getLastActiveDate(),
                current,
                next,
                toNext,
                progressPct,
                LEAGUES,
                events
        );
    }

    public int calculateTaskReward(Task task, LocalDate today) {
        int base = switch (task.getPriority() != null ? task.getPriority() : TaskPriority.MEDIUM) {
            case LOW -> 10;
            case MEDIUM -> 20;
            case HIGH -> 35;
            case URGENT -> 50;
        };

        int onTimeBonus = 0;
        if (task.getDueDate() != null) {
            boolean onOrBeforeDate = !today.isAfter(task.getDueDate());
            boolean onOrBeforeTime = true;
            if (today.equals(task.getDueDate()) && task.getDueTime() != null) {
                onOrBeforeTime = !LocalTime.now().isAfter(task.getDueTime());
            }
            if (onOrBeforeDate && onOrBeforeTime) {
                onTimeBonus = 10;
            }
        }

        int subtaskBonus = 0;
        if (task.getSubtasks() != null && !task.getSubtasks().isEmpty()
                && task.getSubtasks().stream().allMatch(Subtask::isCompleted)) {
            subtaskBonus = 5;
        }

        return base + onTimeBonus + subtaskBonus;
    }

    @Transactional
    public TrophyAwardResult awardTaskCompletion(Task task, LocalDate today) {
        int reward = calculateTaskReward(task, today);
        boolean onTime = task.getDueDate() != null && !today.isAfter(task.getDueDate());
        String reason = onTime
                ? "Completed \"" + trimLabel(task.getTitle()) + "\" on time!"
                : "Completed \"" + trimLabel(task.getTitle()) + "\"";
        task.setTrophiesAwarded(reward);
        taskRepository.saveAndFlush(task);
        return syncProfileFromSourceOfTruth(
                task.getUser().getId(), reason, TrophySourceType.TASK, task.getId(), today, true
        );
    }

    @Transactional
    public TrophyAwardResult revertTaskCompletion(Task task, LocalDate today) {
        int previouslyAwarded = task.getTrophiesAwarded();
        task.setTrophiesAwarded(0);
        taskRepository.saveAndFlush(task);
        if (previouslyAwarded <= 0) {
            UserGameProfile profile = getOrCreateProfile(task.getUser().getId());
            LeagueInfoDto league = resolveLeague(profile.getTrophies());
            return new TrophyAwardResult(0, null, profile.getTrophies(), profile.getCurrentStreak(), league, false, league);
        }
        return syncProfileFromSourceOfTruth(
                task.getUser().getId(),
                "Reopened \"" + trimLabel(task.getTitle()) + "\"",
                TrophySourceType.TASK,
                task.getId(),
                today,
                false
        );
    }

    /**
     * Computes the exact target trophy score for a checklist day/column based on DONE and FAILED counts.
     */
    public int calculateChecklistDayTargetScore(long totalRows, long doneCount, long failedCount) {
        if (totalRows <= 0) {
            return 0;
        }
        long marked = doneCount + failedCount;
        if (marked == 0) {
            return 0;
        }
        if (doneCount == 0 && failedCount > 0) {
            return failedCount >= totalRows ? -25 : -15;
        }
        double ratio = (double) doneCount / (double) totalRows;
        if (ratio >= 1.0) {
            return 40; // Perfect day
        } else if (ratio >= 0.8) {
            return 25; // e.g., 4 out of 5
        } else if (ratio >= 0.6) {
            return 15; // e.g., 3 out of 5
        } else if (ratio >= 0.4) {
            return 5;  // e.g., 2 out of 5
        }
        return 0;
    }

    @Transactional
    public TrophyAwardResult reconcileChecklistDayScore(
            UUID userId,
            Checklist checklist,
            ChecklistColumn column,
            long totalRows,
            long doneCount,
            long failedCount
    ) {
        int targetScore = calculateChecklistDayTargetScore(totalRows, doneCount, failedCount);
        ChecklistDayAward award = dayAwardRepository.findByChecklistIdAndColumnId(checklist.getId(), column.getId())
                .orElseGet(() -> {
                    ChecklistDayAward created = new ChecklistDayAward();
                    created.setUser(checklist.getUser());
                    created.setChecklist(checklist);
                    created.setColumn(column);
                    created.setTrophiesAwarded(0);
                    return created;
                });

        int previous = award.getTrophiesAwarded();
        if (targetScore == previous) {
            UserGameProfile profile = getOrCreateProfile(userId);
            LeagueInfoDto league = resolveLeague(profile.getTrophies());
            return new TrophyAwardResult(0, null, profile.getTrophies(), profile.getCurrentStreak(), league, false, league);
        }

        award.setTrophiesAwarded(targetScore);
        dayAwardRepository.saveAndFlush(award);

        String dayLabel = column.getColumnDate() != null ? column.getColumnDate().toString() : column.getLabel();
        String reason;
        if (targetScore == 40) {
            reason = "Perfect day on " + trimLabel(checklist.getTitle()) + " (" + dayLabel + ": " + doneCount + "/" + totalRows + ")";
        } else if (targetScore > 0) {
            reason = "Checklist progress on " + trimLabel(checklist.getTitle()) + " (" + dayLabel + ": " + doneCount + "/" + totalRows + ")";
        } else if (targetScore < 0) {
            reason = "Missed habits penalty on " + trimLabel(checklist.getTitle()) + " (" + dayLabel + ": 0/" + totalRows + " done)";
        } else {
            reason = "Cleared checklist day on " + trimLabel(checklist.getTitle()) + " (" + dayLabel + ")";
        }

        return syncProfileFromSourceOfTruth(
                userId,
                reason,
                TrophySourceType.CHECKLIST_DAY,
                checklist.getId(),
                column.getColumnDate(),
                doneCount > 0 && targetScore > previous
        );
    }

    /**
     * Recomputes the user's exact trophy balance from the source-of-truth tables
     * (`tasks.trophies_awarded` + `checklist_day_awards.trophies_awarded`) and records
     * only the real effective visible delta in `trophy_events`.
     */
    @Transactional
    public TrophyAwardResult syncProfileFromSourceOfTruth(
            UUID userId,
            String reason,
            TrophySourceType sourceType,
            UUID sourceId,
            LocalDate sourceDate,
            boolean countForStreak
    ) {
        UserGameProfile profile = getOrCreateProfile(userId);
        LeagueInfoDto previousLeague = resolveLeague(profile.getTrophies());

        int before = profile.getTrophies();
        int after = computeAuthoritativeTrophies(userId);
        int effectiveDelta = after - before;

        profile.setTrophies(after);
        if (effectiveDelta > 0) {
            profile.setTotalEarned(profile.getTotalEarned() + effectiveDelta);
        } else if (effectiveDelta < 0) {
            profile.setTotalLost(profile.getTotalLost() + Math.abs(effectiveDelta));
        }

        if (countForStreak) {
            LocalDate today = sourceDate != null ? sourceDate : LocalDate.now();
            LocalDate last = profile.getLastActiveDate();
            if (last == null) {
                profile.setCurrentStreak(1);
                profile.setLastActiveDate(today);
            } else if (last.equals(today)) {
                // already counted today
            } else if (last.equals(today.minusDays(1))) {
                profile.setCurrentStreak(profile.getCurrentStreak() + 1);
                profile.setLastActiveDate(today);
            } else if (today.isAfter(last)) {
                profile.setCurrentStreak(1);
                profile.setLastActiveDate(today);
            }
            if (profile.getCurrentStreak() > profile.getBestStreak()) {
                profile.setBestStreak(profile.getCurrentStreak());
            }
        }

        profileRepository.save(profile);

        if (effectiveDelta != 0) {
            TrophyEvent event = new TrophyEvent();
            event.setUser(profile.getUser());
            event.setDelta(effectiveDelta);
            event.setReason(reason);
            event.setSourceType(sourceType);
            event.setSourceId(sourceId);
            event.setSourceDate(sourceDate);
            eventRepository.save(event);
        }

        LeagueInfoDto nextLeague = resolveLeague(after);
        boolean promoted = nextLeague.minTrophies() > previousLeague.minTrophies();

        return new TrophyAwardResult(effectiveDelta, reason, after, profile.getCurrentStreak(), nextLeague, promoted, previousLeague);
    }

    public LeagueInfoDto resolveLeague(int trophies) {
        LeagueInfoDto matched = LEAGUES.get(0);
        for (LeagueInfoDto league : LEAGUES) {
            if (trophies >= league.minTrophies()) {
                matched = league;
            }
        }
        return matched;
    }

    public LeagueInfoDto resolveNextLeague(LeagueInfoDto current) {
        for (int i = 0; i < LEAGUES.size() - 1; i++) {
            if (LEAGUES.get(i).id().equals(current.id())) {
                return LEAGUES.get(i + 1);
            }
        }
        return null;
    }

    private String trimLabel(String text) {
        if (text == null) return "";
        return text.length() > 48 ? text.substring(0, 45) + "..." : text;
    }
}
