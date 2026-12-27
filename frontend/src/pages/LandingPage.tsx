import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare,
  Download,
  Flame,
  Grid3X3,
  Leaf,
  Lock,
  Moon,
  Palette,
  Repeat,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type DemoState = 'EMPTY' | 'DONE' | 'FAILED';

const DEMO_HABITS = ['Wake Up 6 AM', 'DSA Practice', 'Java Coding', 'Gym Workout', 'Reading'];
const DEMO_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

const INITIAL_DEMO_GRID: DemoState[][] = [
  ['DONE', 'DONE', 'DONE', 'DONE', 'EMPTY'],
  ['DONE', 'DONE', 'FAILED', 'DONE', 'EMPTY'],
  ['DONE', 'DONE', 'DONE', 'DONE', 'EMPTY'],
  ['DONE', 'FAILED', 'DONE', 'DONE', 'EMPTY'],
  ['DONE', 'DONE', 'DONE', 'EMPTY', 'EMPTY'],
];

const FEATURES = [
  {
    icon: CheckSquare,
    accent: 'bg-success/15 text-success border-success/25',
    title: 'Smart Todo Workspace',
    description:
      '7 focused views (Today, Upcoming, All, Pending, In Progress, Completed, Overdue), subtasks, priority filters, search, sorting, and automatic recurring rollover.',
  },
  {
    icon: Grid3X3,
    accent: 'bg-teal/15 text-teal border-teal/25',
    title: 'Custom Checklist Studio',
    description:
      'Design unlimited habit grids with custom rows, columns, and date ranges up to 366 days. Click any cell to cycle Empty, Done (✓), or Failed (✕) with full history preserved.',
  },
  {
    icon: Trophy,
    accent: 'bg-gold/15 text-gold border-gold/25',
    title: 'Leagues, Trophies & Streaks',
    description:
      'Earn trophies for on-time tasks and high-consistency checklist days—or take accountability penalties on missed days. Climb all 9 leagues from Starter to Champion.',
  },
  {
    icon: CalendarDays,
    accent: 'bg-plum/15 text-plum border-plum/25',
    title: 'Leap-Year Calendar',
    description:
      'Navigate across months and years effortlessly. See due, completed, and overdue indicators at a glance alongside overlapping checklists for any month.',
  },
  {
    icon: Download,
    accent: 'bg-primary-soft text-primary border-primary/25',
    title: 'PDF, Print & CSV Exports',
    description:
      'Generate crisp, print-ready habit tracker PDFs and Excel-friendly CSV spreadsheets anytime, plus one-click JSON personal data backups.',
  },
  {
    icon: ShieldCheck,
    accent: 'bg-coral/15 text-coral border-coral/25',
    title: 'Private PostgreSQL Vault',
    description:
      'BCrypt password hashing, rotating DB-backed JWT refresh cookies, strict user data isolation, Flyway migrations, and zero mock or temporary storage.',
  },
];

const LEAGUES = [
  { name: 'Starter', range: '0+', color: '#6F8F63' },
  { name: 'Bronze I', range: '100', color: '#B87333' },
  { name: 'Bronze II', range: '200', color: '#C47D3B' },
  { name: 'Bronze III', range: '300', color: '#D18A46' },
  { name: 'Silver', range: '400', color: '#7F8F9F' },
  { name: 'Gold', range: '700', color: '#D49A2A' },
  { name: 'Platinum', range: '1000', color: '#4B8B96' },
  { name: 'Diamond', range: '1500', color: '#6E6BB8' },
  { name: 'Champion', range: '2200+', color: '#C85A4A' },
];

function nextDemoState(s: DemoState): DemoState {
  if (s === 'EMPTY') return 'DONE';
  if (s === 'DONE') return 'FAILED';
  return 'EMPTY';
}

function demoDayScore(colIndex: number, grid: DemoState[][]): number {
  let done = 0;
  let failed = 0;
  grid.forEach((row) => {
    if (row[colIndex] === 'DONE') done++;
    else if (row[colIndex] === 'FAILED') failed++;
  });
  if (done + failed === 0) return 0;
  if (done === 0 && failed > 0) return -15;
  const r = done / grid.length;
  if (r >= 1) return 40;
  if (r >= 0.8) return 25;
  if (r >= 0.6) return 15;
  if (r >= 0.4) return 5;
  return 0;
}

export function LandingPage() {
  const { theme, toggleTheme } = useAuth();
  const [demoGrid, setDemoGrid] = useState<DemoState[][]>(INITIAL_DEMO_GRID);
  const [demoTrophies, setDemoTrophies] = useState(410);

  const handleDemoClick = (rIdx: number, cIdx: number) => {
    const oldScore = demoDayScore(cIdx, demoGrid);
    const updated = demoGrid.map((row, ri) =>
      ri === rIdx ? row.map((cell, ci) => (ci === cIdx ? nextDemoState(cell) : cell)) : row
    );
    const newScore = demoDayScore(cIdx, updated);
    setDemoGrid(updated);
    setDemoTrophies((t) => Math.max(0, t + (newScore - oldScore)));
  };

  const demoDoneCount = demoGrid.flat().filter((c) => c === 'DONE').length;
  const demoTotalCount = demoGrid.flat().length;
  const demoPercent = Math.round((demoDoneCount / demoTotalCount) * 100);

  return (
    <div className="min-h-screen bg-bg text-ink">
      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-teal text-white shadow-glow">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold tracking-tight text-ink">MyDaily</p>
              <p className="hidden text-[10px] font-medium text-ink-subtle sm:block">
                Personal Productivity OS
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-ink-muted md:flex">
            <a href="#features" className="transition-colors hover:text-primary">
              Features
            </a>
            <a href="#studio" className="transition-colors hover:text-teal">
              Checklist Studio
            </a>
            <a href="#leagues" className="transition-colors hover:text-gold">
              Leagues
            </a>
            <a href="#security" className="transition-colors hover:text-ink">
              Reliability
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
              aria-label="Toggle theme"
            >
              {theme === 'DARK' ? <Sun className="h-4 w-4 text-gold" /> : <Moon className="h-4 w-4 text-plum" />}
            </button>
            <Link to="/login" className="btn-secondary !px-3.5 !py-2">
              Sign in
            </Link>
            <Link to="/register" className="btn-primary !px-4 !py-2">
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-20">
        {/* Soft multi-accent background glow */}
        <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-primary/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-0 h-96 w-96 rounded-full bg-teal/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left Copy */}
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-3.5 py-1.5 text-xs font-bold text-gold">
              <Sparkles className="h-3.5 w-3.5" />
              Tasks • 3-State Habit Grids • Leagues &amp; Trophies
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Turn every daily habit into a{' '}
              <span className="bg-gradient-to-r from-primary via-teal to-gold bg-clip-text text-transparent">
                winning streak.
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
              MyDaily brings your todo list, custom printable checklists, leap-year calendar, and gamified trophy leagues into one calm, PostgreSQL-backed personal workspace built for the entire year.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link to="/register" className="btn-primary !px-6 !py-3.5 !text-base">
                Start Free Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary !px-6 !py-3.5 !text-base">
                Sign In to Account
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-ink-subtle">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" /> Stored safely in PostgreSQL
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-teal" /> Private per-user account
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Palette className="h-4 w-4 text-plum" /> Light &amp; Dark modes synced
              </span>
            </div>
          </div>

          {/* Right Interactive Live Preview */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl border border-border bg-surface/95 p-5 shadow-card backdrop-blur sm:p-6">
              {/* Top Live Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold to-coral text-white shadow-sm">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-gold">Silver League Preview</p>
                    <p className="text-sm font-bold text-ink">{demoTrophies} trophies</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-coral/15 px-2.5 py-1 text-xs font-bold text-coral">
                    <Flame className="h-3.5 w-3.5" /> 12d streak
                  </span>
                  <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">
                    {demoPercent}%
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-xs font-semibold text-ink-muted">
                    Try clicking any cell below (Empty → ✓ → ✕)
                  </p>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-teal">
                    Live Demo
                  </span>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-border">
                  <table className="w-full border-collapse text-left">
                    <thead className="bg-surface-muted/80">
                      <tr>
                        <th className="px-3 py-2 text-[11px] font-bold text-ink">Habit</th>
                        {DEMO_DAYS.map((day, ci) => {
                          const score = demoDayScore(ci, demoGrid);
                          return (
                            <th key={day} className="px-2 py-2 text-center text-[11px] font-bold text-ink-muted">
                              <div>{day}</div>
                              {score !== 0 && (
                                <div
                                  className={`mt-0.5 text-[9px] font-bold ${
                                    score > 0 ? 'text-gold' : 'text-danger'
                                  }`}
                                >
                                  {score > 0 ? `+${score}` : score}
                                </div>
                              )}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {DEMO_HABITS.map((habit, ri) => (
                        <tr key={habit} className="border-t border-border">
                          <td className="px-3 py-2 text-xs font-semibold text-ink whitespace-nowrap">
                            {habit}
                          </td>
                          {DEMO_DAYS.map((day, ci) => {
                            const st = demoGrid[ri][ci];
                            return (
                              <td key={day} className="p-1.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleDemoClick(ri, ci)}
                                  aria-label={`Toggle ${habit} ${day}`}
                                  className={`mx-auto flex h-7 w-7 items-center justify-center rounded-lg border transition-all active:scale-90 ${
                                    st === 'DONE'
                                      ? 'border-success bg-gradient-to-br from-success to-primary text-white shadow-sm'
                                      : st === 'FAILED'
                                      ? 'border-danger bg-danger/15 text-danger'
                                      : 'border-border-strong bg-surface-input hover:border-primary'
                                  }`}
                                >
                                  {st === 'DONE' && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                  {st === 'FAILED' && <X className="h-3.5 w-3.5 stroke-[3]" />}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Subtle Conversion Nudge right inside the interactive preview */}
                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary-soft/50 px-4 py-3">
                  <p className="text-xs font-medium text-ink">
                    Sign in to save your real checklists &amp; climb leagues all year.
                  </p>
                  <Link to="/login" className="shrink-0 text-xs font-bold text-primary hover:underline">
                    Sign in →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="border-y border-border bg-surface/70 py-8">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 text-center sm:px-6 md:grid-cols-4 lg:px-8">
          <div>
            <p className="text-2xl font-extrabold text-primary sm:text-3xl">3-State</p>
            <p className="mt-1 text-xs font-medium text-ink-muted">Empty, ✓ Done &amp; ✕ Missed cells</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-gold sm:text-3xl">9 Leagues</p>
            <p className="mt-1 text-xs font-medium text-ink-muted">Starter through Champion</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-teal sm:text-3xl">366 Days</p>
            <p className="mt-1 text-xs font-medium text-ink-muted">Leap-year-safe checklist grids</p>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-plum sm:text-3xl">100%</p>
            <p className="mt-1 text-xs font-medium text-ink-muted">PostgreSQL-persisted history</p>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Everything Included</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Built for real daily consistency, not throwaway demos.
          </h2>
          <p className="mt-3 text-sm text-ink-muted sm:text-base">
            Every feature works together seamlessly—from morning task planning to year-long archived habit grids.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, accent, title, description }) => (
            <div
              key={title}
              className="card p-6 transition-all duration-150 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${accent}`}>
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Checklist Studio Highlight */}
      <section id="studio" className="border-y border-border bg-surface/60 py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal/15 px-3 py-1 text-xs font-bold text-teal">
              <Grid3X3 className="h-3.5 w-3.5" /> Checklist Studio
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Your printable habit PDF—now alive, editable, and scored.
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              Pick any start and end date, enter custom row names like <em>Wake Up Early</em>, <em>Java Practice</em>, or <em>Gym</em>, choose Dates, Days, Weeks, or Custom columns, and generate an interactive matrix in one click.
            </p>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                Tick <strong className="text-ink">✓</strong> when completed or mark{' '}
                <strong className="text-danger">✕</strong> when missed for honest tracking
              </li>
              <li className="flex items-center gap-2.5">
                <Repeat className="h-4 w-4 shrink-0 text-teal" />
                Rename rows or extend dates without losing a single ticked record
              </li>
              <li className="flex items-center gap-2.5">
                <Download className="h-4 w-4 shrink-0 text-primary" />
                Export clean landscape PDFs, Excel-ready CSVs, or print anytime
              </li>
            </ul>
            <div className="pt-2">
              <Link to="/register" className="btn-primary !px-5 !py-3">
                Create Your First Checklist <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="card space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">How Daily Checklist Scoring Works</h3>
              <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-[11px] font-bold text-gold">
                Automatic
              </span>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-success/10 px-4 py-2.5">
                <span className="font-semibold text-ink">100% Habits Done (Perfect Day)</span>
                <span className="font-bold text-success">+40 trophies</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-surface-muted/60 px-4 py-2.5">
                <span className="text-ink-muted">80% – 99% Done (e.g., 4 of 5)</span>
                <span className="font-bold text-success">+25 trophies</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-surface-muted/60 px-4 py-2.5">
                <span className="text-ink-muted">60% – 79% Done (e.g., 3 of 5)</span>
                <span className="font-bold text-teal">+15 trophies</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-surface-muted/60 px-4 py-2.5">
                <span className="text-ink-muted">40% – 59% Done (e.g., 2 of 5)</span>
                <span className="font-bold text-primary">+5 trophies</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-danger/25 bg-danger/10 px-4 py-2.5">
                <span className="font-semibold text-danger">0 Done &amp; Marked Failed (✕)</span>
                <span className="font-bold text-danger">-15 to -25 trophies</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Leagues Showcase */}
      <section id="leagues" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-gold">Gamified Motivation</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Every task pushes you up the League Ladder.
          </h2>
          <p className="mt-3 text-sm text-ink-muted sm:text-base">
            Earn base trophies by priority, collect +10 on-time bonuses, and unlock promotions with confetti celebrations.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {LEAGUES.map((league) => (
            <div
              key={league.name}
              className="card flex flex-col items-center p-3.5 text-center transition-transform duration-150 hover:-translate-y-1"
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: league.color }}
              >
                <Trophy className="h-5 w-5" />
              </div>
              <p className="mt-2.5 text-xs font-bold text-ink">{league.name}</p>
              <p className="mt-0.5 text-[11px] font-semibold text-ink-subtle">{league.range}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Security & Reliability */}
      <section id="security" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="card grid grid-cols-1 gap-8 p-8 md:grid-cols-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">Step 1</p>
            <h3 className="mt-1 text-lg font-bold text-ink">Create your personal account</h3>
            <p className="mt-1.5 text-sm text-ink-muted">
              Protected with BCrypt hashing, HttpOnly rotating refresh cookies, and complete per-user database isolation.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal">Step 2</p>
            <h3 className="mt-1 text-lg font-bold text-ink">Plan tasks &amp; custom checklists</h3>
            <p className="mt-1.5 text-sm text-ink-muted">
              Every record is stored in PostgreSQL with Flyway migrations—never wiped on restart and exportable anytime.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gold">Step 3</p>
            <h3 className="mt-1 text-lg font-bold text-ink">Build streaks &amp; climb leagues</h3>
            <p className="mt-1.5 text-sm text-ink-muted">
              Tick off tasks on time, keep your daily habit grid green, and watch your trophies grow throughout the entire year.
            </p>
          </div>
        </div>
      </section>

      {/* Dramatic Final CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div
          className="relative overflow-hidden rounded-3xl px-6 py-14 text-center text-white shadow-card sm:px-12"
          style={{
            background: 'linear-gradient(130deg, #3D7A50 0%, #2E8696 55%, #C88A22 100%)',
          }}
        >
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-amber-200/20 blur-3xl" />

          <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ready to make consistency feel effortless?
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm text-white/90 sm:text-base">
            Step into your calm, gamified workspace. Create your account in seconds or sign in to continue your streak.
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-primary shadow-lg transition-transform hover:scale-[1.02]"
            >
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/15 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/25"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface/80 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-ink-subtle sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-teal text-white">
              <Leaf className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-ink">MyDaily</span>
            <span>• Personal Todo &amp; Daily Checklist Manager</span>
          </div>
          <div className="flex items-center gap-5 font-medium">
            <Link to="/login" className="hover:text-primary">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-primary">
              Register
            </Link>
            <span>React • Spring Boot • PostgreSQL • Flyway</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
