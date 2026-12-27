import { useEffect } from 'react';
import {
  Award,
  CheckCircle2,
  Flame,
  Lock,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

export function LeaguesPage() {
  const { profile, refreshProfile } = useGame();

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  if (!profile) {
    return <LoadingSpinner label="Loading your leagues and trophies..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Leagues &amp; Trophies
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Turn every task and daily checklist into momentum. Climb from Starter to Champion!
        </p>
      </div>

      {/* Hero Current League Card */}
      <div
        className="relative overflow-hidden rounded-3xl border border-border p-6 text-white shadow-card sm:p-8"
        style={{
          background: `linear-gradient(135deg, ${profile.currentLeague.accentColor} 0%, #2E8696 55%, #457D52 100%)`,
        }}
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-gold/25 blur-2xl" />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl border border-white/30 bg-white/20 backdrop-blur-sm shadow-lg">
              <Trophy className="h-10 w-10 text-white" />
            </div>
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                <Sparkles className="h-3 w-3" /> Current League
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">{profile.currentLeague.name}</h2>
              <p className="mt-1 text-sm text-white/90">
                <strong className="text-lg">{profile.trophies}</strong> trophies total
                {profile.nextLeague ? (
                  <span>
                    {' '}
                    • <strong>{profile.trophiesToNextLeague}</strong> more to unlock{' '}
                    <strong>{profile.nextLeague.name}</strong>
                  </span>
                ) : (
                  <span> • Top League achieved!</span>
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-3 backdrop-blur-sm">
              <p className="flex items-center justify-center gap-1 text-xs text-white/80">
                <Flame className="h-3.5 w-3.5 text-amber-200" /> Streak
              </p>
              <p className="mt-1 text-xl font-bold">{profile.currentStreak}d</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-3 backdrop-blur-sm">
              <p className="text-xs text-white/80">Earned</p>
              <p className="mt-1 text-xl font-bold">+{profile.totalEarned}</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-3 backdrop-blur-sm">
              <p className="text-xs text-white/80">Lost</p>
              <p className="mt-1 text-xl font-bold">-{profile.totalLost}</p>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="relative mt-6">
          <div className="mb-1.5 flex justify-between text-xs font-semibold text-white/90">
            <span>{profile.currentLeague.name} ({profile.currentLeague.minTrophies})</span>
            <span>
              {profile.nextLeague
                ? `${profile.nextLeague.name} (${profile.nextLeague.minTrophies})`
                : 'MAX RANK'}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-black/25">
            <div
              className="h-full rounded-full bg-gradient-to-r from-white via-amber-200 to-amber-300 transition-all duration-500"
              style={{ width: `${profile.leagueProgressPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* League Ladder */}
      <div className="card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-gold" />
          <h2 className="text-lg font-bold text-ink">League Ladder</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {profile.allLeagues.map((league) => {
            const unlocked = profile.trophies >= league.minTrophies;
            const isCurrent = profile.currentLeague.id === league.id;
            return (
              <div
                key={league.id}
                className={`relative flex items-center gap-3.5 rounded-2xl border p-4 transition-all ${
                  isCurrent
                    ? 'border-gold bg-gold/10 shadow-soft ring-1 ring-gold/30'
                    : unlocked
                    ? 'border-primary/30 bg-primary-soft/35'
                    : 'border-border bg-surface-muted/40 opacity-75'
                }`}
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                  style={{
                    backgroundColor: unlocked ? league.accentColor : '#8A968A',
                  }}
                >
                  {unlocked ? <Trophy className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-ink">{league.name}</h3>
                    {isCurrent && (
                      <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        You
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-ink-muted">
                    {league.maxTrophies
                      ? `${league.minTrophies} – ${league.maxTrophies} trophies`
                      : `${league.minTrophies}+ trophies`}
                  </p>
                </div>
                {unlocked && !isCurrent && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Rules + Activity Feed */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* How to earn */}
        <div className="card space-y-5 p-6">
          <h2 className="text-lg font-bold text-ink">How Trophies Work</h2>

          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-primary">
              Todo List Rewards
            </h3>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li className="flex items-center justify-between rounded-xl bg-surface-muted/50 px-3.5 py-2">
                <span>Low Priority Task</span>
                <span className="font-bold text-success">+10</span>
              </li>
              <li className="flex items-center justify-between rounded-xl bg-surface-muted/50 px-3.5 py-2">
                <span>Medium Priority Task</span>
                <span className="font-bold text-success">+20</span>
              </li>
              <li className="flex items-center justify-between rounded-xl bg-surface-muted/50 px-3.5 py-2">
                <span>High Priority Task</span>
                <span className="font-bold text-success">+35</span>
              </li>
              <li className="flex items-center justify-between rounded-xl bg-surface-muted/50 px-3.5 py-2">
                <span>Urgent Priority Task</span>
                <span className="font-bold text-success">+50</span>
              </li>
              <li className="flex items-center justify-between rounded-xl border border-gold/30 bg-gold/10 px-3.5 py-2">
                <span className="font-medium text-ink">On-Time Completion Bonus</span>
                <span className="font-bold text-gold">+10 bonus</span>
              </li>
              <li className="flex items-center justify-between rounded-xl border border-teal/30 bg-teal/10 px-3.5 py-2">
                <span className="font-medium text-ink">All Subtasks Completed Bonus</span>
                <span className="font-bold text-teal">+5 bonus</span>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-teal">
              Daily Checklist Scoring (per column/day)
            </h3>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li className="flex items-center justify-between rounded-xl bg-success/10 px-3.5 py-2">
                <span className="font-medium text-ink">100% Done (Perfect Day)</span>
                <span className="font-bold text-success">+40</span>
              </li>
              <li className="flex items-center justify-between rounded-xl bg-surface-muted/50 px-3.5 py-2">
                <span>80% – 99% Done (e.g., 4 of 5)</span>
                <span className="font-bold text-success">+25</span>
              </li>
              <li className="flex items-center justify-between rounded-xl bg-surface-muted/50 px-3.5 py-2">
                <span>60% – 79% Done (e.g., 3 of 5)</span>
                <span className="font-bold text-teal">+15</span>
              </li>
              <li className="flex items-center justify-between rounded-xl bg-surface-muted/50 px-3.5 py-2">
                <span>40% – 59% Done (e.g., 2 of 5)</span>
                <span className="font-bold text-primary">+5</span>
              </li>
              <li className="flex items-center justify-between rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-danger">
                  <XCircle className="h-4 w-4" /> 0 Done &amp; Marked Failed (✕)
                </span>
                <span className="font-bold text-danger">-15 to -25</span>
              </li>
            </ul>
            <p className="mt-2.5 text-xs text-ink-subtle">
              Click any checklist cell to cycle: <strong>Empty → ✓ Done → ✕ Failed → Empty</strong>. Scores update live without double counting.
            </p>
          </div>
        </div>

        {/* Recent Trophy History */}
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-bold text-ink">Recent Trophy Activity</h2>
          {profile.recentEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-strong py-12 text-center text-sm text-ink-subtle">
              Complete your first task or tick a checklist habit to start earning trophies!
            </div>
          ) : (
            <ul className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
              {profile.recentEvents.map((ev) => {
                const positive = ev.delta > 0;
                return (
                  <li
                    key={ev.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted/35 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          positive ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'
                        }`}
                      >
                        {positive ? (
                          <TrendingUp className="h-4 w-4" />
                        ) : (
                          <TrendingDown className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{ev.reason}</p>
                        <p className="text-[11px] text-ink-subtle">
                          {new Date(ev.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        positive ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger'
                      }`}
                    >
                      {positive ? `+${ev.delta}` : ev.delta}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
