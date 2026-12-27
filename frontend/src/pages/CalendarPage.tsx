import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  Plus,
} from 'lucide-react';
import { calendarApi, categoryApi, taskApi } from '../services/api';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useGame } from '../context/GameContext';
import type { CalendarMonthData, Category, Task, TaskPayload, TaskStatus } from '../types';
import {
  buildCalendarCells,
  formatDisplayDate,
  getLocalToday,
  getMonthName,
} from '../utils/date';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { PriorityBadge } from '../components/ui/Badges';
import { ProgressBar } from '../components/ui/ProgressBar';
import { TaskFormModal } from '../components/tasks/TaskFormModal';

const WEEKDAYS_MON = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAYS_SUN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPage() {
  const { user } = useAuth();
  const { handleAward } = useGame();
  const toast = useToast();
  const todayIso = getLocalToday();
  const now = new Date();
  const weekStartsOn = user?.preferences?.weekStartsOn || 'MONDAY';

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [data, setData] = useState<CalendarMonthData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const loadMonth = useCallback(async () => {
    setLoading(true);
    try {
      const [monthData, cats] = await Promise.all([
        calendarApi.getMonth(year, month),
        categoryApi.list(),
      ]);
      setData(monthData);
      setCategories(cats);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not load calendar data.'));
    } finally {
      setLoading(false);
    }
  }, [year, month, toast]);

  useEffect(() => {
    loadMonth();
  }, [loadMonth]);

  const cells = useMemo(
    () => buildCalendarCells(year, month, weekStartsOn),
    [year, month, weekStartsOn]
  );

  const selectedDayTasks = useMemo(
    () => (data?.tasks || []).filter((t) => t.dueDate === selectedDate),
    [data, selectedDate]
  );

  const goPrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const t = new Date();
    setYear(t.getFullYear());
    setMonth(t.getMonth() + 1);
    setSelectedDate(todayIso);
  };

  const handleSaveTask = async (payload: TaskPayload) => {
    await taskApi.create(payload);
    toast.success(`Task scheduled for ${formatDisplayDate(payload.dueDate || selectedDate)}.`);
    await loadMonth();
  };

  const handleToggleStatus = async (task: Task) => {
    const next: TaskStatus = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    try {
      const res = await taskApi.updateStatus(task.id, next);
      handleAward(res.trophyAward);
      await loadMonth();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const weekdayHeaders = weekStartsOn === 'MONDAY' ? WEEKDAYS_MON : WEEKDAYS_SUN;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Calendar</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Navigate months and years with clear due-date, completion, and checklist indicators.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={goToday} className="btn-secondary !py-2">
            Today
          </button>
          <button onClick={() => setModalOpen(true)} className="btn-primary !py-2">
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Month Grid */}
        <div className="card p-5 xl:col-span-2">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">
              {getMonthName(month)} {year}
            </h2>
            <div className="flex items-center gap-2">
              <button
                onClick={goPrevMonth}
                className="btn-secondary !p-2"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="input-field !w-36 !py-1.5"
                aria-label="Select month"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {getMonthName(m)}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={year}
                min={1970}
                max={2100}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (v >= 1970 && v <= 2100) setYear(v);
                }}
                className="input-field !w-24 !py-1.5"
                aria-label="Select year"
              />
              <button
                onClick={goNextMonth}
                className="btn-secondary !p-2"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading month..." />
          ) : (
            <>
              <div className="grid grid-cols-7 gap-1.5 pb-2 text-center text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                {weekdayHeaders.map((w) => (
                  <div key={w}>{w}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {cells.map((cell) => {
                  const indicator = data?.days?.[cell.date];
                  const isToday = cell.date === todayIso;
                  const isSelected = cell.date === selectedDate;
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      onClick={() => setSelectedDate(cell.date)}
                      className={`flex min-h-[76px] flex-col items-start justify-between rounded-xl border p-2 text-left transition-colors sm:min-h-[88px] ${
                        isSelected
                          ? 'border-primary bg-primary-soft/60 ring-1 ring-primary/30'
                          : isToday
                          ? 'border-primary/40 bg-surface'
                          : cell.inMonth
                          ? 'border-border bg-surface hover:bg-surface-muted/50'
                          : 'border-transparent bg-surface-muted/30 text-ink-subtle opacity-60'
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          isToday ? 'bg-primary text-primary-fg' : 'text-ink'
                        }`}
                      >
                        {cell.day}
                      </span>

                      {indicator && (
                        <div className="flex flex-wrap items-center gap-1 pt-1">
                          {indicator.completedTasks > 0 && (
                            <span
                              className="rounded-full bg-success/15 px-1.5 py-0.5 text-[10px] font-bold text-success"
                              title={`${indicator.completedTasks} completed`}
                            >
                              {indicator.completedTasks}✓
                            </span>
                          )}
                          {indicator.pendingTasks > 0 && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                indicator.hasOverdue
                                  ? 'bg-danger/15 text-danger'
                                  : 'bg-warning/15 text-warning'
                              }`}
                              title={`${indicator.pendingTasks} pending`}
                            >
                              {indicator.pendingTasks}
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-border pt-3 text-xs text-ink-subtle">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-success/60" /> Completed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/70" /> Upcoming / Due
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-danger/70" /> Overdue
                </span>
              </div>
            </>
          )}
        </div>

        {/* Selected Date Details & Checklists */}
        <div className="space-y-5">
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-ink">{formatDisplayDate(selectedDate)}</h3>
                <p className="text-xs text-ink-subtle">
                  {selectedDayTasks.length}{' '}
                  {selectedDayTasks.length === 1 ? 'task' : 'tasks'} scheduled
                </p>
              </div>
              <button onClick={() => setModalOpen(true)} className="btn-secondary !px-3 !py-1.5 !text-xs">
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            {selectedDayTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border-strong py-6 text-center text-xs text-ink-subtle">
                No tasks due on this date.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {selectedDayTasks.map((t) => {
                  const done = t.status === 'COMPLETED';
                  return (
                    <li
                      key={t.id}
                      className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-muted/40 p-3"
                    >
                      <button
                        onClick={() => handleToggleStatus(t)}
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done
                            ? 'border-primary bg-primary text-primary-fg'
                            : 'border-border-strong bg-surface-input'
                        }`}
                        aria-label="Toggle task completion"
                      >
                        {done && <CheckCircle2 className="h-3 w-3" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-medium ${done ? 'text-ink-subtle line-through' : 'text-ink'}`}>
                          {t.title}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <PriorityBadge priority={t.priority} />
                          {t.dueTime && <span className="text-[11px] text-ink-subtle">{t.dueTime.slice(0, 5)}</span>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-ink">
              <Grid3X3 className="h-4 w-4 text-primary" />
              Checklists This Month
            </h3>
            {!data || data.overlappingChecklists.length === 0 ? (
              <p className="py-4 text-center text-xs text-ink-subtle">
                No checklists overlap {getMonthName(month)} {year}.
              </p>
            ) : (
              <div className="space-y-3">
                {data.overlappingChecklists.map((cl) => (
                  <Link
                    key={cl.id}
                    to={`/checklists/${cl.id}`}
                    className="block rounded-xl border border-border bg-surface-muted/35 p-3 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-ink">{cl.title}</span>
                      <span className="text-xs font-bold text-primary">{cl.completionPercentage}%</span>
                    </div>
                    <ProgressBar value={cl.completionPercentage} className="mt-2" heightClass="h-1.5" />
                    <p className="mt-1.5 text-[11px] text-ink-subtle">
                      {formatDisplayDate(cl.startDate)} – {formatDisplayDate(cl.endDate)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <TaskFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
        categories={categories}
        defaultDate={selectedDate}
      />
    </div>
  );
}
