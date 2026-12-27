import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Flame,
  Grid3X3,
  ListTodo,
  Plus,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGame } from '../context/GameContext';
import { useToast } from '../context/ToastContext';
import { categoryApi, dashboardApi, taskApi } from '../services/api';
import { getApiErrorMessage } from '../api/client';
import type { Category, DashboardSummary, Task, TaskPayload, TaskStatus } from '../types';
import { formatDisplayDate, getGreeting, getLocalToday } from '../utils/date';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { ProgressBar } from '../components/ui/ProgressBar';
import { PriorityBadge } from '../components/ui/Badges';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export function DashboardPage() {
  const { user } = useAuth();
  const { profile, handleAward } = useGame();
  const toast = useToast();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const loadDashboard = useCallback(async () => {
    setError(null);
    try {
      const [dash, cats] = await Promise.all([dashboardApi.getSummary(), categoryApi.list()]);
      setSummary(dash);
      setCategories(cats);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load your daily dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveTask = async (payload: TaskPayload, taskId?: string) => {
    if (taskId) {
      await taskApi.update(taskId, payload);
      toast.success('Task updated.');
    } else {
      await taskApi.create(payload);
      toast.success('Task added to your day.');
    }
    await loadDashboard();
  };

  const handleToggleTask = async (task: Task, nextStatus: TaskStatus) => {
    try {
      const res = await taskApi.updateStatus(task.id, nextStatus);
      handleAward(res.trophyAward);
      if (res.nextRecurringTask) {
        toast.success(`Completed! Next occurrence scheduled for ${formatDisplayDate(res.nextRecurringTask.dueDate)}.`);
      } else {
        toast.success(
          nextStatus === 'COMPLETED'
            ? res.trophyAward && res.trophyAward.delta > 0
              ? `Task completed! +${res.trophyAward.delta} trophies!`
              : 'Task completed.'
            : 'Task reopened.'
        );
      }
      await loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    try {
      await taskApi.remove(deletingTask.id);
      toast.success('Task deleted.');
      setDeletingTask(null);
      await loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading today's overview..." />;
  }

  if (error || !summary) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm font-medium text-danger">{error || 'Unable to display dashboard.'}</p>
        <button onClick={loadDashboard} className="btn-secondary mt-4">
          Try again
        </button>
      </div>
    );
  }

  const firstName = user?.fullName?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Here is your daily task focus and active checklist progress.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
          <Link to="/checklists/new" className="btn-secondary">
            <Grid3X3 className="h-4 w-4" />
            Checklist Studio
          </Link>
        </div>
      </div>

      {/* Gamified League & Trophy Banner */}
      {profile && (
        <Link
          to="/leagues"
          className="relative block overflow-hidden rounded-3xl p-5 text-white shadow-card transition-transform duration-150 hover:scale-[1.005] sm:p-6"
          style={{
            background: `linear-gradient(125deg, #3D7A50 0%, #2E8696 58%, ${profile.currentLeague.accentColor} 100%)`,
          }}
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/30 bg-white/20 backdrop-blur-sm">
                <Trophy className="h-7 w-7 text-amber-200" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                  {profile.currentLeague.name} League
                </p>
                <p className="text-2xl font-bold leading-tight">
                  {profile.trophies} <span className="text-sm font-medium text-white/85">trophies</span>
                </p>
                <p className="mt-0.5 text-xs text-white/85">
                  {profile.nextLeague
                    ? `${profile.trophiesToNextLeague} trophies to ${profile.nextLeague.name}`
                    : 'Champion league reached!'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-white/20 bg-white/15 px-3.5 py-2 text-center backdrop-blur-sm">
                <p className="flex items-center gap-1 text-[11px] text-white/85">
                  <Flame className="h-3.5 w-3.5 text-amber-200" /> Streak
                </p>
                <p className="text-lg font-bold">{profile.currentStreak}d</p>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/15 px-3.5 py-2 text-center backdrop-blur-sm">
                <p className="text-[11px] text-white/85">Best</p>
                <p className="text-lg font-bold">{profile.bestStreak}d</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-primary shadow-sm">
                View Leagues <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>

          <div className="relative mt-4 h-2 w-full overflow-hidden rounded-full bg-black/25">
            <div
              className="h-full rounded-full bg-gradient-to-r from-white via-amber-200 to-amber-300 transition-all duration-500"
              style={{ width: `${profile.leagueProgressPercentage}%` }}
            />
          </div>
        </Link>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card border-t-4 border-t-teal p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Today&apos;s Tasks</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal/15 text-teal">
              <ListTodo className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-ink">{summary.totalTodayTasks}</p>
          <p className="mt-1 text-xs text-ink-muted">Scheduled for today</p>
        </div>

        <div className="card border-t-4 border-t-success p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Completed</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-success/15 text-success">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-success">{summary.completedTodayTasks}</p>
          <p className="mt-1 text-xs text-ink-muted">{summary.todayCompletionPercentage}% of today&apos;s plan</p>
        </div>

        <div className="card border-t-4 border-t-gold p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Pending</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold/15 text-gold">
              <CircleDashed className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-ink">{summary.pendingTodayTasks}</p>
          <p className="mt-1 text-xs text-ink-muted">Remaining today</p>
        </div>

        <div className="card border-t-4 border-t-danger p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Overdue</span>
            <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${summary.overdueTasks > 0 ? 'bg-danger/15 text-danger' : 'bg-surface-muted text-ink-subtle'}`}>
              <AlertCircle className="h-4 w-4" />
            </div>
          </div>
          <p className={`mt-3 text-3xl font-bold ${summary.overdueTasks > 0 ? 'text-danger' : 'text-ink'}`}>
            {summary.overdueTasks}
          </p>
          <Link to="/tasks?view=OVERDUE" className="mt-1 inline-block text-xs font-medium text-primary hover:underline">
            Review overdue
          </Link>
        </div>
      </div>

      {/* Progress Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Daily Task Completion</h2>
              <p className="text-xs text-ink-muted">
                {summary.completedTodayTasks} of {summary.totalTodayTasks} tasks completed today
              </p>
            </div>
            <span className="rounded-xl bg-primary-soft px-3 py-1.5 text-sm font-bold text-primary">
              {summary.todayCompletionPercentage}%
            </span>
          </div>
          <ProgressBar value={summary.todayCompletionPercentage} className="mt-4" heightClass="h-3" />
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Today&apos;s Checklist Progress</h2>
              <p className="text-xs text-ink-muted">
                {summary.todayChecklistChecked} of {summary.todayChecklistTotal} habit boxes ticked today
              </p>
            </div>
            <span className="rounded-xl bg-primary-soft px-3 py-1.5 text-sm font-bold text-primary">
              {summary.todayChecklistPercentage}%
            </span>
          </div>
          <ProgressBar value={summary.todayChecklistPercentage} className="mt-4" heightClass="h-3" />
        </div>
      </div>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Today's Tasks */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink">Today&apos;s Focus</h2>
            <Link to="/tasks?view=TODAY" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              Open Todo List <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {summary.todayTasks.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-6 w-6" />}
              title="No tasks scheduled for today"
              description="Add your first task for today to keep your day structured and calm."
              action={
                <button
                  onClick={() => {
                    setEditingTask(null);
                    setTaskModalOpen(true);
                  }}
                  className="btn-primary"
                >
                  <Plus className="h-4 w-4" />
                  Create Today&apos;s Task
                </button>
              }
            />
          ) : (
            <div className="card divide-y divide-border overflow-hidden">
              {summary.todayTasks.map((task) => {
                const done = task.status === 'COMPLETED';
                return (
                  <div key={task.id} className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-surface-muted/40">
                    <button
                      onClick={() => handleToggleTask(task, done ? 'PENDING' : 'COMPLETED')}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        done
                          ? 'border-primary bg-primary text-primary-fg'
                          : 'border-border-strong bg-surface-input hover:border-primary'
                      }`}
                      aria-label={done ? 'Reopen task' : 'Complete task'}
                    >
                      {done && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm font-medium ${done ? 'text-ink-subtle line-through' : 'text-ink'}`}>
                        {task.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-subtle">
                        {task.category && <span>{task.category.name}</span>}
                        {task.dueTime && <span>• {task.dueTime.slice(0, 5)}</span>}
                      </div>
                    </div>
                    <PriorityBadge priority={task.priority} />
                  </div>
                );
              })}
            </div>
          )}

          {/* Active Checklists Covering Today */}
          <div className="pt-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink">Active Checklists Today</h2>
              <Link to="/checklists" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {summary.todayChecklists.length === 0 ? (
              <EmptyState
                icon={<Grid3X3 className="h-6 w-6" />}
                title="No active date checklist covers today"
                description="Generate a custom habit tracker in Checklist Studio to tick off your daily routines."
                action={
                  <Link to="/checklists/new" className="btn-secondary">
                    <Plus className="h-4 w-4" />
                    Generate Checklist
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {summary.todayChecklists.map((cl) => (
                  <Link
                    key={cl.checklistId}
                    to={`/checklists/${cl.checklistId}`}
                    className="card p-4 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-ink">{cl.title}</h3>
                        {cl.category && <p className="text-xs text-ink-subtle">{cl.category}</p>}
                      </div>
                      <span className="text-xs font-bold text-primary">{cl.completionPercentage}%</span>
                    </div>
                    <ProgressBar value={cl.completionPercentage} className="mt-3" heightClass="h-2" />
                    <p className="mt-2 text-xs text-ink-muted">
                      {cl.checkedToday} of {cl.totalToday} completed today
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Upcoming Deadlines & Overdue */}
        <div className="space-y-6">
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
                <CalendarClock className="h-4 w-4 text-primary" />
                Upcoming Deadlines
              </h2>
              <Link to="/calendar" className="text-xs font-medium text-primary hover:underline">
                Calendar
              </Link>
            </div>
            {summary.upcomingDeadlines.length === 0 ? (
              <p className="py-4 text-center text-xs text-ink-subtle">No upcoming deadlines in the next 14 days.</p>
            ) : (
              <ul className="space-y-2.5">
                {summary.upcomingDeadlines.map((t) => (
                  <li key={t.id} className="rounded-xl border border-border bg-surface-muted/40 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-ink">{t.title}</p>
                      <PriorityBadge priority={t.priority} />
                    </div>
                    <p className="mt-1 text-xs text-ink-subtle">{formatDisplayDate(t.dueDate)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {summary.overdueTaskList.length > 0 && (
            <div className="card border-danger/30 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-danger">
                  <AlertCircle className="h-4 w-4" />
                  Overdue Tasks
                </h2>
                <Link to="/tasks?view=OVERDUE" className="text-xs font-medium text-danger hover:underline">
                  View all
                </Link>
              </div>
              <ul className="space-y-2.5">
                {summary.overdueTaskList.map((t) => (
                  <li key={t.id} className="rounded-xl border border-danger/20 bg-danger/5 p-3">
                    <p className="text-sm font-medium text-ink">{t.title}</p>
                    <p className="mt-0.5 text-xs text-danger">Due {formatDisplayDate(t.dueDate)}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
        categories={categories}
        editingTask={editingTask}
        defaultDate={getLocalToday()}
      />

      <ConfirmDialog
        open={!!deletingTask}
        title="Delete task?"
        description={`"${deletingTask?.title}" and its subtasks will be permanently deleted.`}
        confirmLabel="Delete"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTask(null)}
      />
    </div>
  );
}
