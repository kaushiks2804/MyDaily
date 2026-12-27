import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Flame, Sparkles, TrendingDown, Trophy, X } from 'lucide-react';
import { gameApi } from '../services/api';
import { useAuth } from './AuthContext';
import type { GameProfile, LeagueInfo, TrophyAwardResult } from '../types';

interface TrophyBurst {
  id: number;
  delta: number;
  reason?: string;
}

interface GameContextValue {
  profile: GameProfile | null;
  refreshProfile: () => Promise<void>;
  handleAward: (award?: TrophyAwardResult | null) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

let burstSeq = 0;

const CONFETTI_COLORS = ['#457D52', '#D49422', '#2E8696', '#765CB2', '#D65B4E', '#8FC99A'];

function ConfettiBurst({ activeKey }: { activeKey: number }) {
  const pieces = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2;
    const distance = 60 + (i % 3) * 32;
    const tx = Math.cos(angle) * distance;
    const ty = Math.sin(angle) * distance - 24;
    const rot = (i % 2 === 0 ? 1 : -1) * (120 + i * 22);
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    return { i, tx, ty, rot, color };
  });

  return (
    <div
      key={activeKey}
      className="pointer-events-none fixed left-1/2 top-24 z-[60] h-0 w-0"
      aria-hidden="true"
    >
      {pieces.map((p) => (
        <span
          key={p.i}
          className="absolute h-2.5 w-2.5 rounded-sm animate-confetti-fall"
          style={{
            backgroundColor: p.color,
            ['--tx' as string]: `${p.tx}px`,
            ['--ty' as string]: `${p.ty}px`,
            ['--rot' as string]: `${p.rot}deg`,
          }}
        />
      ))}
    </div>
  );
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<GameProfile | null>(null);
  const [burst, setBurst] = useState<TrophyBurst | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const [promotion, setPromotion] = useState<LeagueInfo | null>(null);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      return;
    }
    try {
      const data = await gameApi.getProfile();
      setProfile(data);
    } catch {
      // silent fallback
    }
  }, [user]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const handleAward = useCallback(
    (award?: TrophyAwardResult | null) => {
      if (!award || award.delta === 0) return;

      const id = ++burstSeq;
      setBurst({ id, delta: award.delta, reason: award.reason });
      if (award.delta > 0) {
        setConfettiKey((k) => k + 1);
      }
      if (award.promoted && award.currentLeague) {
        setPromotion(award.currentLeague);
      }

      window.setTimeout(() => {
        setBurst((cur) => (cur?.id === id ? null : cur));
      }, 2100);

      // Update immediately then refresh full profile (for events + next league progress)
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              trophies: award.totalTrophies,
              currentStreak: award.currentStreak,
              currentLeague: award.currentLeague,
            }
          : prev
      );
      refreshProfile();
    },
    [refreshProfile]
  );

  return (
    <GameContext.Provider value={{ profile, refreshProfile, handleAward }}>
      {children}

      {/* Confetti Burst on Positive Rewards */}
      {confettiKey > 0 && <ConfettiBurst activeKey={confettiKey} />}

      {/* Floating Trophy Pill */}
      {burst && (
        <div
          key={burst.id}
          className="no-print pointer-events-none fixed left-1/2 top-16 z-[60] -translate-x-1/2"
        >
          <div
            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold shadow-modal animate-float-up ${
              burst.delta > 0
                ? 'border-gold/40 bg-gradient-to-r from-primary to-gold text-white'
                : 'border-danger/40 bg-surface text-danger'
            }`}
          >
            {burst.delta > 0 ? (
              <Trophy className="h-4 w-4 shrink-0" />
            ) : (
              <TrendingDown className="h-4 w-4 shrink-0" />
            )}
            <span>
              {burst.delta > 0 ? `+${burst.delta}` : burst.delta} Trophies
            </span>
          </div>
        </div>
      )}

      {/* League Promotion Celebration Modal */}
      {promotion && (
        <div className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-3xl border border-gold/40 bg-surface p-7 text-center shadow-modal animate-pop-in">
            <button
              onClick={() => setPromotion(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-subtle hover:bg-surface-muted hover:text-ink"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <div
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl text-white shadow-gold-glow"
              style={{
                background: `linear-gradient(135deg, ${promotion.accentColor}, #D49422)`,
              }}
            >
              <Trophy className="h-10 w-10" />
            </div>
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold">
              <Sparkles className="h-3.5 w-3.5" /> League Promoted!
            </p>
            <h2 className="mt-2 text-2xl font-bold text-ink">{promotion.name}</h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Amazing consistency! You unlocked {promotion.name} at {promotion.minTrophies} trophies.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-primary">
              <Flame className="h-4 w-4 text-gold" /> Keep the momentum rolling!
            </div>
            <button onClick={() => setPromotion(null)} className="btn-primary mt-6 w-full">
              Awesome, let&apos;s go!
            </button>
          </div>
        </div>
      )}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used within GameProvider');
  }
  return ctx;
}
