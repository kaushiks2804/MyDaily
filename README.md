# MyDaily — Personal Todo & Daily Checklist Manager

A calm, pistachio-green, full-stack personal productivity application designed for reliable daily use all year long. Every account, task, subtask, category, custom checklist, ticked box, and theme preference is persisted in **PostgreSQL** with **Flyway** migrations and secured with **JWT + DB-backed rotating refresh tokens** and **BCrypt**.

---

## Technology Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router, Lucide React, Axios, React Hook Form, jsPDF + jspdf-autotable
- **Backend:** Java 21, Spring Boot 3.4, Spring Web, Spring Data JPA, Spring Security, Spring Validation, JWT (`jjwt`), BCrypt
- **Database:** PostgreSQL 17 (with Flyway migrations, Hibernate `ddl-auto: validate`)

---

## Architecture Overview

```
todolist/
├── backend/                          # Spring Boot REST API
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/mydaily/
│       │   ├── config/               # Typed configuration properties
│       │   ├── controller/           # REST endpoints (Auth, Tasks, Checklists, Calendar, Dashboard, Preferences, Backup)
│       │   ├── dto/                  # Request/Response Java records
│       │   ├── entity/               # JPA entities & enums
│       │   ├── exception/            # Global error handling & structured ApiError
│       │   ├── mapper/               # Entity -> DTO mappers
│       │   ├── repository/           # Spring Data JPA repositories
│       │   ├── security/             # JWT provider, filter, SecurityConfig, UserPrincipal
│       │   └── service/              # Transactional business logic
│       ├── main/resources/
│       │   ├── application.yml
│       │   └── db/migration/
│       │       └── V1__init_schema.sql
│       └── test/
│           ├── java/com/mydaily/MyDailyIntegrationTest.java
│           └── resources/application-test.yml
├── frontend/                         # React + Vite + TypeScript UI
│   ├── src/
│   │   ├── api/                      # Axios client + silent 401 token refresh
│   │   ├── components/               # Reusable UI components & task modals
│   │   ├── context/                  # AuthContext (theme sync + session) & ToastContext
│   │   ├── layouts/                  # Responsive sidebar AppLayout
│   │   ├── pages/                    # Dashboard, Tasks, Checklist Studio, Detail Grid, Calendar, Settings, Auth
│   │   ├── services/                 # Typed API wrappers
│   │   ├── types/                    # Shared TypeScript DTO interfaces
│   │   └── utils/                    # Local date helpers, leap-year calendar builder, PDF export
├── docker-compose.yml                # Optional PostgreSQL 17 container
├── .env.example                      # Environment variable template
└── README.md
```

---

## Key Features

- **Pistachio Green Light & Dark Themes:** Stored in PostgreSQL (`user_preferences.theme`), synced seamlessly across login and refresh with zero flash on load.
- **Reliable Authentication:** BCrypt (cost 12), short-lived in-memory JWT access tokens, `HttpOnly` `SameSite=Lax` rotating refresh tokens hashed with SHA-256 in PostgreSQL, strict user isolation on every endpoint.
- **Todo Workspace:** Today / Upcoming / All / Pending / In Progress / Completed / Overdue views, search, status/priority/category/date filters, sorting, subtasks, recurring schedules (`DAILY`, `WEEKDAYS`, `WEEKLY`, `MONTHLY`) that preserve history and automatically spawn the next occurrence on completion.
- **Checklist Studio:** Generate unlimited custom checklists with custom row names, column modes (`DATES`, `DAYS`, `WEEKS`, `CUSTOM`), leap-year-safe date ranges (up to 366 days), interactive sticky checkbox grid with per-cell latest-wins request queuing, structure editing that preserves existing ticked cells (and prompts before destructive removals), archive history, print view, PDF export, and CSV export.
- **Calendar:** Month & year navigation, leap-year safe, due-date/completed/overdue indicators, day inspector, and overlapping checklist links.
- **Long-Term Reliability:** Flyway migrations (`clean-disabled: true`), `ddl-auto: validate`, zero mock/seed data, one-click JSON personal data backup from **Settings**.

---

## 1. PostgreSQL Database Setup

### Option A: Local PostgreSQL 17 (Windows)
> Note: On this machine, the `postgresql-x64-17` service is currently running on port **5433** (standard default on other machines is `5432`).

Create the `mydaily` database using `psql`:

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5433 -U postgres -c "CREATE DATABASE mydaily;"
```

Flyway automatically creates and migrates all tables on backend startup and **never** drops or resets your data.

### Option B: Docker Compose (optional)
```powershell
docker compose up -d
```

---

## 2. Environment Variables

Copy `.env.example` to `.env` (or export these variables in your PowerShell session before running the backend). Never commit real passwords or secrets.

Generate a strong 256-bit+ Base64 `JWT_SECRET` in PowerShell:
```powershell
[Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

Example PowerShell environment setup:
```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5433/mydaily"
$env:DB_USERNAME = "postgres"
$env:DB_PASSWORD = "YOUR_POSTGRES_PASSWORD"
$env:JWT_SECRET = "YOUR_GENERATED_BASE64_SECRET"
$env:CORS_ALLOWED_ORIGINS = "http://localhost:5173"
$env:COOKIE_SECURE = "false"
```

---

## 3. Running the Backend (Spring Boot)

```powershell
cd backend
# If `mvn` is installed on PATH:
mvn spring-boot:run

# Or using your cached Maven binary:
& "$env:USERPROFILE\.m2\wrapper\dists\apache-maven-3.10.3\d66aee2d13b8f80518bd21ac0daccd459804803d5c5d2675c6e0e074099fd28b\bin\mvn.cmd" spring-boot:run
```

Backend API runs at: `http://localhost:8080`
Health check: `http://localhost:8080/api/health`

### Running Backend Integration Tests
```powershell
cd backend
mvn test
```

---

## 4. Running the Frontend (React + Vite)

Open a second terminal:
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` requests directly to `http://localhost:8080`.

### Building Frontend for Production
```powershell
cd frontend
npm.cmd run build
```

---

## 5. Backup & Restore Guide

### In-App Personal JSON Backup
Go to **Settings → Personal Data Backup → Download JSON Backup**. This exports your profile preferences, categories, tasks, subtasks, and all checklists (including every ticked cell and archived history).

### PostgreSQL Full Backup (`pg_dump`)
```powershell
& "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe" -h localhost -p 5433 -U postgres -F c -f "mydaily-$(Get-Date -Format yyyy-MM-dd).backup" mydaily
```

### PostgreSQL Restore (`pg_restore`)
```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5433 -U postgres -c "CREATE DATABASE mydaily_restored;"
& "C:\Program Files\PostgreSQL\17\bin\pg_restore.exe" -h localhost -p 5433 -U postgres -d mydaily_restored -v "mydaily-2026-12-27.backup"
```

---

## 6. Database Schema Summary

- `users` — user accounts (`email` UNIQUE, BCrypt `password_hash`)
- `user_preferences` — `theme` (`LIGHT`/`DARK`), `week_starts_on`, `default_task_view`
- `refresh_tokens` — SHA-256 hashed rotating refresh tokens with expiration & revocation
- `task_categories` — user-scoped task categories with color
- `tasks` — tasks with priority, status, due date/time, recurrence rule, completion timestamp
- `subtasks` — ordered subtask items cascading from `tasks`
- `checklists` — custom checklist definitions (`start_date`, `end_date`, `column_mode`, `archived`)
- `checklist_rows` — stable row IDs so renaming preserves ticked cells
- `checklist_columns` — stable column IDs + optional `column_date` for safe date-range edits
- `checklist_cells` — UNIQUE(`row_id`, `column_id`) cell state with `checked_at` timestamp
