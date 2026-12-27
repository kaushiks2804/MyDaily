import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CheckSquare,
  Flame,
  Grid3X3,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGame } from '../context/GameContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../api/client';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, accent: 'text-primary bg-primary-soft' },
  { to: '/tasks', label: 'Todo List', icon: CheckSquare, end: false, accent: 'text-success bg-success/15' },
  { to: '/checklists', label: 'Checklist Studio', icon: Grid3X3, end: false, accent: 'text-teal bg-teal/15' },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, end: false, accent: 'text-plum bg-plum/15' },
  { to: '/leagues', label: 'Leagues & Trophies', icon: Trophy, end: false, accent: 'text-gold bg-gold/15' },
  { to: '/settings', label: 'Settings', icon: Settings, end: false, accent: 'text-ink bg-surface-muted' },
];

export function AppLayout() {
  const { user, theme, toggleTheme, logout } = useAuth();
  const { profile } = useGame();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleToggleTheme = async () => {
    try {
      await toggleTheme();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save theme preference.'));
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out safely.');
    navigate('/login');
  };

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5">
        <NavLink to="/" className="flex items-center gap-2.5" onClick={() => setSidebarOpen(false)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-teal text-white shadow-glow">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-ink">MyDaily</p>
            <p className="text-[11px] font-medium text-ink-subtle">Gamified daily planner</p>
          </div>
        </NavLink>
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Live League & Trophy Pill */}
      {profile && (
        <div className="px-4 pb-3">
          <NavLink
            to="/leagues"
            onClick={() => setSidebarOpen(false)}
            className="block rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/10 via-surface to-primary-soft/50 p-3 transition-all hover:border-gold/50 hover:shadow-soft"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-sm"
                  style={{ backgroundColor: profile.currentLeague.accentColor }}
                >
                  <Trophy className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-ink">{profile.currentLeague.name}</p>
                  <p className="text-[11px] font-semibold text-gold">{profile.trophies} trophies</p>
                </div>
              </div>
              {profile.currentStreak > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-coral/15 px-2 py-0.5 text-[11px] font-bold text-coral">
                  <Flame className="h-3 w-3" /> {profile.currentStreak}
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary via-teal to-gold transition-all duration-300"
                style={{ width: `${profile.leagueProgressPercentage}%` }}
              />
            </div>
          </NavLink>
        </div>
      )}

      {/* Quick Action */}
      <div className="px-4 pb-4">
        <button
          onClick={() => {
            setSidebarOpen(false);
            navigate('/checklists/new');
          }}
          className="btn-primary w-full"
        >
          <Plus className="h-4 w-4" />
          New Checklist
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end, accent }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? `${accent} font-semibold shadow-soft`
                  : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Theme Toggle & User Footer */}
      <div className="space-y-3 border-t border-border p-4">
        <button
          onClick={handleToggleTheme}
          className="flex w-full items-center justify-between rounded-xl border border-border bg-surface-input px-3.5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
        >
          <span className="flex items-center gap-2.5">
            {theme === 'DARK' ? (
              <Sun className="h-4 w-4 text-gold" />
            ) : (
              <Moon className="h-4 w-4 text-plum" />
            )}
            <span>{theme === 'DARK' ? 'Light Mode' : 'Dark Mode'}</span>
          </span>
          <span className="rounded-md bg-primary-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
            {theme === 'DARK' ? 'Dark' : 'Light'}
          </span>
        </button>

        <div className="flex items-center gap-3 rounded-xl bg-surface-muted/70 px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-teal text-xs font-bold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{user?.fullName}</p>
            <p className="truncate text-xs text-ink-subtle">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-lg p-1.5 text-ink-subtle transition-colors hover:bg-surface hover:text-danger"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-bg text-ink">
      {/* Desktop Sidebar */}
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border bg-surface/95 backdrop-blur lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="h-full w-72 max-w-[85vw] border-r border-border bg-surface shadow-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-ink-muted hover:bg-surface-muted hover:text-ink"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-teal text-white">
              <Leaf className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-ink">MyDaily</span>
          </div>
          <div className="flex items-center gap-1">
            {profile && (
              <NavLink
                to="/leagues"
                className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-bold text-gold"
              >
                <Trophy className="h-3.5 w-3.5" /> {profile.trophies}
              </NavLink>
            )}
            <button
              onClick={handleToggleTheme}
              className="rounded-xl p-2 text-ink-muted hover:bg-surface-muted hover:text-primary"
              aria-label="Toggle theme"
            >
              {theme === 'DARK' ? <Sun className="h-5 w-5 text-gold" /> : <Moon className="h-5 w-5 text-plum" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
