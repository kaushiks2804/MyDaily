-- =============================================================================
-- MyDaily — Initial Relational Schema (V1)
-- Compatible with PostgreSQL 14+ (and H2 PostgreSQL compatibility mode in tests)
-- =============================================================================

CREATE TABLE users (
    id              UUID            PRIMARY KEY,
    full_name       VARCHAR(120)    NOT NULL,
    email           VARCHAR(180)    NOT NULL,
    password_hash   VARCHAR(255)    NOT NULL,
    enabled         BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_users_email UNIQUE (email)
);

CREATE TABLE user_preferences (
    id                  UUID        PRIMARY KEY,
    user_id             UUID        NOT NULL,
    theme               VARCHAR(16) NOT NULL DEFAULT 'LIGHT',
    week_starts_on      VARCHAR(16) NOT NULL DEFAULT 'MONDAY',
    default_task_view   VARCHAR(32) NOT NULL DEFAULT 'TODAY',
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_user_preferences_user UNIQUE (user_id),
    CONSTRAINT fk_user_preferences_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_user_preferences_theme CHECK (theme IN ('LIGHT', 'DARK')),
    CONSTRAINT chk_user_preferences_week_start CHECK (week_starts_on IN ('MONDAY', 'SUNDAY')),
    CONSTRAINT chk_user_preferences_default_view CHECK (
        default_task_view IN ('TODAY', 'UPCOMING', 'ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE')
    )
);

CREATE TABLE refresh_tokens (
    id          UUID            PRIMARY KEY,
    user_id     UUID            NOT NULL,
    token_hash  VARCHAR(128)    NOT NULL,
    expires_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked     BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_refresh_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens (expires_at);

CREATE TABLE task_categories (
    id          UUID            PRIMARY KEY,
    user_id     UUID            NOT NULL,
    name        VARCHAR(60)     NOT NULL,
    color       VARCHAR(16)     NOT NULL DEFAULT '#6F8F63',
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_task_categories_user_name UNIQUE (user_id, name),
    CONSTRAINT fk_task_categories_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_task_categories_user ON task_categories (user_id);

CREATE TABLE tasks (
    id                  UUID            PRIMARY KEY,
    user_id             UUID            NOT NULL,
    category_id         UUID,
    title               VARCHAR(200)    NOT NULL,
    description         TEXT,
    priority            VARCHAR(16)     NOT NULL DEFAULT 'MEDIUM',
    status              VARCHAR(16)     NOT NULL DEFAULT 'PENDING',
    due_date            DATE,
    due_time            TIME,
    recurrence_type     VARCHAR(16)     NOT NULL DEFAULT 'NONE',
    recurrence_interval INTEGER         NOT NULL DEFAULT 1,
    completed_at        TIMESTAMP WITH TIME ZONE,
    created_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_tasks_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_tasks_category FOREIGN KEY (category_id) REFERENCES task_categories (id) ON DELETE SET NULL,
    CONSTRAINT chk_tasks_priority CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    CONSTRAINT chk_tasks_status CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED')),
    CONSTRAINT chk_tasks_recurrence CHECK (recurrence_type IN ('NONE', 'DAILY', 'WEEKDAYS', 'WEEKLY', 'MONTHLY')),
    CONSTRAINT chk_tasks_recurrence_interval CHECK (recurrence_interval >= 1 AND recurrence_interval <= 365)
);

CREATE INDEX idx_tasks_user_due_date ON tasks (user_id, due_date);
CREATE INDEX idx_tasks_user_status ON tasks (user_id, status);
CREATE INDEX idx_tasks_user_priority ON tasks (user_id, priority);
CREATE INDEX idx_tasks_category ON tasks (category_id);

CREATE TABLE subtasks (
    id          UUID            PRIMARY KEY,
    task_id     UUID            NOT NULL,
    title       VARCHAR(200)    NOT NULL,
    completed   BOOLEAN         NOT NULL DEFAULT FALSE,
    sort_order  INTEGER         NOT NULL DEFAULT 0,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_subtasks_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE
);

CREATE INDEX idx_subtasks_task_order ON subtasks (task_id, sort_order);

CREATE TABLE checklists (
    id              UUID            PRIMARY KEY,
    user_id         UUID            NOT NULL,
    title           VARCHAR(160)    NOT NULL,
    description     TEXT,
    category        VARCHAR(60),
    start_date      DATE            NOT NULL,
    end_date        DATE            NOT NULL,
    column_mode     VARCHAR(16)     NOT NULL DEFAULT 'DATES',
    archived        BOOLEAN         NOT NULL DEFAULT FALSE,
    archived_at     TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_checklists_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_checklists_dates CHECK (end_date >= start_date),
    CONSTRAINT chk_checklists_column_mode CHECK (column_mode IN ('DATES', 'DAYS', 'WEEKS', 'CUSTOM'))
);

CREATE INDEX idx_checklists_user_archived ON checklists (user_id, archived);
CREATE INDEX idx_checklists_user_dates ON checklists (user_id, start_date, end_date);

CREATE TABLE checklist_rows (
    id              UUID            PRIMARY KEY,
    checklist_id    UUID            NOT NULL,
    label           VARCHAR(120)    NOT NULL,
    sort_order      INTEGER         NOT NULL DEFAULT 0,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_checklist_rows_checklist FOREIGN KEY (checklist_id) REFERENCES checklists (id) ON DELETE CASCADE
);

CREATE INDEX idx_checklist_rows_checklist_order ON checklist_rows (checklist_id, sort_order);

CREATE TABLE checklist_columns (
    id              UUID            PRIMARY KEY,
    checklist_id    UUID            NOT NULL,
    label           VARCHAR(60)     NOT NULL,
    column_date     DATE,
    sort_order      INTEGER         NOT NULL DEFAULT 0,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_checklist_columns_checklist FOREIGN KEY (checklist_id) REFERENCES checklists (id) ON DELETE CASCADE
);

CREATE INDEX idx_checklist_columns_checklist_order ON checklist_columns (checklist_id, sort_order);
CREATE INDEX idx_checklist_columns_checklist_date ON checklist_columns (checklist_id, column_date);

CREATE TABLE checklist_cells (
    id              UUID            PRIMARY KEY,
    checklist_id    UUID            NOT NULL,
    row_id          UUID            NOT NULL,
    column_id       UUID            NOT NULL,
    checked         BOOLEAN         NOT NULL DEFAULT FALSE,
    checked_at      TIMESTAMP WITH TIME ZONE,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_checklist_cells_row_col UNIQUE (row_id, column_id),
    CONSTRAINT fk_checklist_cells_checklist FOREIGN KEY (checklist_id) REFERENCES checklists (id) ON DELETE CASCADE,
    CONSTRAINT fk_checklist_cells_row FOREIGN KEY (row_id) REFERENCES checklist_rows (id) ON DELETE CASCADE,
    CONSTRAINT fk_checklist_cells_column FOREIGN KEY (column_id) REFERENCES checklist_columns (id) ON DELETE CASCADE
);

CREATE INDEX idx_checklist_cells_checklist_checked ON checklist_cells (checklist_id, checked);
