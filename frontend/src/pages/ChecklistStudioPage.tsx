import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Grid3X3, Plus, Sparkles, Trash2 } from 'lucide-react';
import { checklistApi } from '../services/api';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { ChecklistColumnMode } from '../types';
import { daysBetweenInclusive, formatIsoDate } from '../utils/date';

const SUGGESTED_HABIT_ROWS = [
  'Wake Up Early',
  'Gym',
  'Java Practice',
  'DSA',
  'SQL Practice',
  'React Learning',
  'Project Development',
  'Reading',
  'Daily Revision',
  'Sleep On Time',
];

function getDefaultMonthBounds(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { start: formatIsoDate(start), end: formatIsoDate(end) };
}

export function ChecklistStudioPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const defaults = useMemo(() => getDefaultMonthBounds(), []);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [startDate, setStartDate] = useState(defaults.start);
  const [endDate, setEndDate] = useState(defaults.end);
  const [columnMode, setColumnMode] = useState<ChecklistColumnMode>('DATES');

  const [rows, setRows] = useState<string[]>(['', '', '']);
  const [rowCountInput, setRowCountInput] = useState('3');

  const [customColumns, setCustomColumns] = useState<string[]>(['Week 1', 'Week 2', 'Week 3', 'Week 4']);
  const [colCountInput, setColCountInput] = useState('4');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const dateColumnCount = useMemo(() => {
    const count = daysBetweenInclusive(startDate, endDate);
    return count > 0 ? count : 0;
  }, [startDate, endDate]);

  const effectiveColumnCount = columnMode === 'DATES' ? dateColumnCount : customColumns.length;
  const filledRowsCount = rows.filter((r) => r.trim().length > 0).length;

  const handleApplyRowCount = (countStr: string) => {
    setRowCountInput(countStr);
    const n = parseInt(countStr, 10);
    if (isNaN(n) || n < 1 || n > 100) return;
    setRows((prev) => {
      if (n > prev.length) return [...prev, ...Array(n - prev.length).fill('')];
      return prev.slice(0, n);
    });
  };

  const handleApplyColumnCount = (countStr: string) => {
    setColCountInput(countStr);
    const n = parseInt(countStr, 10);
    if (isNaN(n) || n < 1 || n > 366) return;
    setCustomColumns((prev) => {
      if (n > prev.length) {
        const prefix = columnMode === 'WEEKS' ? 'Week' : columnMode === 'DAYS' ? 'Day' : 'Col';
        return [
          ...prev,
          ...Array.from({ length: n - prev.length }, (_, idx) => `${prefix} ${prev.length + idx + 1}`),
        ];
      }
      return prev.slice(0, n);
    });
  };

  const handleModeChange = (mode: ChecklistColumnMode) => {
    setColumnMode(mode);
    if (mode === 'DAYS') {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      setCustomColumns(days);
      setColCountInput('7');
    } else if (mode === 'WEEKS') {
      setCustomColumns(['Week 1', 'Week 2', 'Week 3', 'Week 4']);
      setColCountInput('4');
    } else if (mode === 'CUSTOM') {
      setCustomColumns(['Column 1', 'Column 2', 'Column 3', 'Column 4']);
      setColCountInput('4');
    }
  };

  const handleFillSampleHabits = () => {
    setRows([...SUGGESTED_HABIT_ROWS]);
    setRowCountInput(String(SUGGESTED_HABIT_ROWS.length));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Please enter a checklist title.');
      return;
    }
    if (!startDate || !endDate || endDate < startDate) {
      setError('End date must be on or after the start date.');
      return;
    }
    const cleanRows = rows.map((r) => r.trim()).filter(Boolean);
    if (cleanRows.length === 0) {
      setError('Please enter at least one row name.');
      return;
    }
    if (columnMode === 'DATES') {
      if (dateColumnCount < 1 || dateColumnCount > 366) {
        setError('Date range must be between 1 and 366 days.');
        return;
      }
    } else {
      const cleanCols = customColumns.map((c) => c.trim()).filter(Boolean);
      if (cleanCols.length === 0) {
        setError('Please enter at least one column label.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await checklistApi.create({
        title: trimmedTitle,
        description: description.trim() || undefined,
        category: category.trim() || undefined,
        startDate,
        endDate,
        columnMode,
        rows: cleanRows,
        columns: columnMode === 'DATES' ? undefined : customColumns.map((c) => c.trim()).filter(Boolean),
      });
      toast.success(`"${created.title}" generated with ${created.totalBoxes} interactive checkboxes.`);
      navigate(`/checklists/${created.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not generate checklist.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/checklists" className="btn-secondary !px-3 !py-2">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Checklist Studio</h1>
          <p className="text-sm text-ink-muted">
            Configure your custom rows, columns, and date range to generate an interactive tracker.
          </p>
        </div>
      </div>

      <form onSubmit={handleGenerate} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Configuration */}
        <div className="space-y-6 lg:col-span-2">
          {error && (
            <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
              {error}
            </div>
          )}

          {/* Basics */}
          <div className="card space-y-4 p-6">
            <h2 className="text-base font-semibold text-ink">1. Checklist Details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-ink">Checklist title *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., January Daily Habits"
                  className="input-field"
                  maxLength={160}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-ink">Category (optional)</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g., Habits, Placement Prep, Fitness"
                  className="input-field"
                  maxLength={60}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink">Start date *</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink">End date *</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-ink">Description (optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What are you aiming to stay consistent with?"
                  className="input-field min-h-[72px] resize-y"
                  maxLength={3000}
                />
              </div>
            </div>
          </div>

          {/* Columns Configuration */}
          <div className="card space-y-4 p-6">
            <h2 className="text-base font-semibold text-ink">2. Column Headers</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(
                [
                  { id: 'DATES', label: 'Dates', sub: 'Auto from range' },
                  { id: 'DAYS', label: 'Days', sub: 'Mon–Sun labels' },
                  { id: 'WEEKS', label: 'Weeks', sub: 'Week 1, Week 2...' },
                  { id: 'CUSTOM', label: 'Custom', sub: 'Your own labels' },
                ] as { id: ChecklistColumnMode; label: string; sub: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleModeChange(mode.id)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    columnMode === mode.id
                      ? 'border-primary bg-primary-soft text-ink'
                      : 'border-border bg-surface-input text-ink-muted hover:border-border-strong'
                  }`}
                >
                  <p className="text-sm font-semibold">{mode.label}</p>
                  <p className="mt-0.5 text-[11px] text-ink-subtle">{mode.sub}</p>
                </button>
              ))}
            </div>

            {columnMode === 'DATES' ? (
              <div className="rounded-xl border border-border bg-surface-muted/50 p-4 text-sm text-ink-muted">
                Automatically generates{' '}
                <strong className="text-ink">{dateColumnCount} date column(s)</strong> from{' '}
                <strong className="text-ink">{startDate}</strong> to{' '}
                <strong className="text-ink">{endDate}</strong>. Works seamlessly across month boundaries and leap years.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <label className="text-sm font-medium text-ink">Number of columns:</label>
                  <input
                    type="number"
                    min={1}
                    max={366}
                    value={colCountInput}
                    onChange={(e) => handleApplyColumnCount(e.target.value)}
                    className="input-field !w-24 !py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...customColumns, `Col ${customColumns.length + 1}`];
                      setCustomColumns(next);
                      setColCountInput(String(next.length));
                    }}
                    className="btn-secondary !px-3 !py-1.5 !text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add column
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {customColumns.map((col, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={col}
                        onChange={(e) =>
                          setCustomColumns((prev) => prev.map((c, i) => (i === idx ? e.target.value : c)))
                        }
                        placeholder={`Column ${idx + 1}`}
                        className="input-field !py-2"
                        maxLength={60}
                      />
                      {customColumns.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = customColumns.filter((_, i) => i !== idx);
                            setCustomColumns(next);
                            setColCountInput(String(next.length));
                          }}
                          className="rounded-lg p-1.5 text-ink-subtle hover:bg-danger/10 hover:text-danger"
                          aria-label="Remove column"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Rows Configuration */}
          <div className="card space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">3. Row Names (Habits / Items)</h2>
              <button
                type="button"
                onClick={handleFillSampleHabits}
                className="btn-ghost !text-xs !text-primary"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Insert 10 sample labels
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-medium text-ink">Number of rows:</label>
              <input
                type="number"
                min={1}
                max={100}
                value={rowCountInput}
                onChange={(e) => handleApplyRowCount(e.target.value)}
                className="input-field !w-24 !py-1.5"
              />
              <button
                type="button"
                onClick={() => {
                  const next = [...rows, ''];
                  setRows(next);
                  setRowCountInput(String(next.length));
                }}
                className="btn-secondary !px-3 !py-1.5 !text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add row
              </button>
            </div>

            <div className="space-y-2.5">
              {rows.map((label, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <span className="w-7 text-right text-xs font-semibold text-ink-subtle">{idx + 1}.</span>
                  <input
                    type="text"
                    value={label}
                    onChange={(e) =>
                      setRows((prev) => prev.map((r, i) => (i === idx ? e.target.value : r)))
                    }
                    placeholder={`Enter row ${idx + 1} name (e.g., Wake Up Early)`}
                    className="input-field !py-2"
                    maxLength={120}
                  />
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = rows.filter((_, i) => i !== idx);
                        setRows(next);
                        setRowCountInput(String(next.length));
                      }}
                      className="rounded-lg p-2 text-ink-subtle hover:bg-danger/10 hover:text-danger"
                      aria-label="Remove row"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Summary Panel */}
        <div className="lg:col-span-1">
          <div className="card sticky top-6 space-y-5 p-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Grid3X3 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-ink">Grid Summary</h3>
                <p className="text-xs text-ink-subtle">Live preview before generating</p>
              </div>
            </div>

            <dl className="space-y-3 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Named rows</dt>
                <dd className="font-semibold text-ink">{filledRowsCount}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Columns</dt>
                <dd className="font-semibold text-ink">{effectiveColumnCount}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-3">
                <dt className="font-medium text-ink">Interactive checkboxes</dt>
                <dd className="text-base font-bold text-primary">
                  {filledRowsCount * effectiveColumnCount}
                </dd>
              </div>
            </dl>

            <p className="text-xs leading-relaxed text-ink-muted">
              Every tick is persisted immediately in PostgreSQL. You can rename rows, add or remove columns, adjust the date range, print, or export to PDF and CSV anytime.
            </p>

            <button type="submit" disabled={submitting} className="btn-primary w-full !py-3">
              {submitting ? 'Generating Grid...' : 'Generate Checklist'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
