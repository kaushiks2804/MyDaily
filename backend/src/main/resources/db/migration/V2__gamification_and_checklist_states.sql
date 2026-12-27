-- =============================================================================
-- MyDaily — V2 Migration: Gamification (Trophies, Leagues, Streaks) & 3-State Checklist Cells
-- Safe incremental migration: preserves 100% of existing user data.
-- =============================================================================

-- 1. Add 3-state cell column ('EMPTY', 'DONE', 'FAILED') and backfill from existing `checked` boolean
ALTER TABLE checklist_cells
    ADD COLUMN state VARCHAR(16) NOT NULL DEFAULT 'EMPTY';

UPDATE checklist_cells
SET state = CASE WHEN checked = TRUE THEN 'DONE' ELSE 'EMPTY' END;

ALTER TABLE checklist_cells
    ADD CONSTRAINT chk_checklist_cells_state CHECK (state IN ('EMPTY', 'DONE', 'FAILED'));

-- 2. Track exact trophies awarded on a task so reopening reverses cleanly (anti-farming)
ALTER TABLE tasks
    ADD COLUMN trophies_awarded INTEGER NOT NULL DEFAULT 0;

-- 3. Persistent user game profile (trophies, streak, totals)
CREATE TABLE user_game_profiles (
    user_id             UUID        PRIMARY KEY,
    trophies            INTEGER     NOT NULL DEFAULT 0,
    total_earned        INTEGER     NOT NULL DEFAULT 0,
    total_lost          INTEGER     NOT NULL DEFAULT 0,
    current_streak      INTEGER     NOT NULL DEFAULT 0,
    best_streak         INTEGER     NOT NULL DEFAULT 0,
    last_active_date    DATE,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_game_profiles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_game_profiles_trophies CHECK (trophies >= 0)
);

-- 4. Full transparent trophy ledger / activity feed
CREATE TABLE trophy_events (
    id              UUID            PRIMARY KEY,
    user_id         UUID            NOT NULL,
    delta           INTEGER         NOT NULL,
    reason          VARCHAR(200)    NOT NULL,
    source_type     VARCHAR(24)     NOT NULL,
    source_id       UUID,
    source_date     DATE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_trophy_events_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_trophy_events_source CHECK (source_type IN ('TASK', 'CHECKLIST_DAY', 'STREAK_BONUS'))
);

CREATE INDEX idx_trophy_events_user_created ON trophy_events (user_id, created_at DESC);

-- 5. Tracks exact net trophies applied per checklist column (day) for idempotent delta recomputation
CREATE TABLE checklist_day_awards (
    id                  UUID        PRIMARY KEY,
    user_id             UUID        NOT NULL,
    checklist_id        UUID        NOT NULL,
    column_id           UUID        NOT NULL,
    trophies_awarded    INTEGER     NOT NULL DEFAULT 0,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_checklist_day_awards_col UNIQUE (checklist_id, column_id),
    CONSTRAINT fk_day_awards_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_day_awards_checklist FOREIGN KEY (checklist_id) REFERENCES checklists (id) ON DELETE CASCADE,
    CONSTRAINT fk_day_awards_column FOREIGN KEY (column_id) REFERENCES checklist_columns (id) ON DELETE CASCADE
);

CREATE INDEX idx_day_awards_checklist ON checklist_day_awards (checklist_id);
