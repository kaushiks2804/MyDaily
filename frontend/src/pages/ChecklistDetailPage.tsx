import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  Check,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  Settings2,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { checklistApi } from '../services/api';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useGame } from '../context/GameContext';
import type { ChecklistCellState, ChecklistDetail } from '../types';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatDisplayDate, getLocalToday } from '../utils/date';
import { exportChecklistToPdf } from '../utils/pdfExport';

function nextCellState(current: ChecklistCellState): ChecklistCellState {
  if (current === 'EMPTY') return 'DONE';
  if (current === 'DONE') return 'FAILED';
  return 'EMPTY';
}

function computeDayScore(totalRows: number, doneCount: number, failedCount: number): number {
  if (totalRows <= 0 || doneCount + failedCount === 0) return 0;
  if (doneCount === 0 && failedCount > 0) return failedCount >= totalRows ? -25 : -15;
  const ratio = doneCount / totalRows;
  if (ratio >= 1.0) return 40;
  if (ratio >= 0.8) return 25;
  if (ratio >= 0.6) return 15;
  if (ratio >= 0.4) return 5;
  return 0;
}

export function ChecklistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { handleAward } = useGame();
  const todayIso = getLocalToday();

  const [checklist, setChecklist] = useState<ChecklistDetail | null>(null);
  const [stateMap, setStateMap] = useState<Map<string, ChecklistCellState>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Rapid-click per-cell queue ensures consistent DB state
  const cellQueueRef = useRef<Map<string, Promise<void>>>(new Map());
  const cellVersionRef = useRef<Map<string, number>>(new Map());

  // Structure & Edit Modals
  const [structureOpen, setStructureOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCat, setEditCat] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [newRowLabel, setNewRowLabel] = useState('');
  const [newColLabel, setNewColLabel] = useState('');
  const [newColDate, setNewColDate] = useState('');
  const [rowDrafts, setRowDrafts] = useState<Record<string, string>>({});
  const [colDrafts, setColDrafts] = useState<Record<string, string>>({});

  // Confirmations
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const hydrateChecklist = useCallback((data: ChecklistDetail) => {
    setChecklist(data);
    const map = new Map<string, ChecklistCellState>();
    data.cells.forEach((c) => {
      const st: ChecklistCellState = c.state || (c.checked ? 'DONE' : 'EMPTY');
      if (st !== 'EMPTY') map.set(`${c.rowId}:${c.columnId}`, st);
    });
    setStateMap(map);
    setEditTitle(data.title);
    setEditDesc(data.description || '');
    setEditCat(data.category || '');
    setEditStart(data.startDate);
    setEditEnd(data.endDate);
    const rd: Record<string, string> = {};
    data.rows.forEach((r) => (rd[r.id] = r.label));
    setRowDrafts(rd);
    const cd: Record<string, string> = {};
    data.columns.forEach((c) => (cd[c.id] = c.label));
    setColDrafts(cd);
  }, []);

  const loadChecklist = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const data = await checklistApi.get(id);
      hydrateChecklist(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Checklist not found.'));
    } finally {
      setLoading(false);
    }
  }, [id, hydrateChecklist]);

  useEffect(() => {
    loadChecklist();
  }, [loadChecklist]);

  const recalcStats = (current: ChecklistDetail, nextMap: Map<string, ChecklistCellState>): ChecklistDetail => {
    const rowCount = current.rows.length;
    const colCount = current.columns.length;
    const totalBoxes = rowCount * colCount;
    let checkedBoxes = 0;
    let failedBoxes = 0;

    const rows = current.rows.map((r) => {
      let rc = 0;
      let rf = 0;
      current.columns.forEach((c) => {
        const st = nextMap.get(`${r.id}:${c.id}`) || 'EMPTY';
        if (st === 'DONE') rc++;
        else if (st === 'FAILED') rf++;
      });
      checkedBoxes += rc;
      failedBoxes += rf;
      return {
        ...r,
        checkedCount: rc,
        failedCount: rf,
        totalCount: colCount,
        completionPercentage: colCount > 0 ? Math.round((rc * 1000) / colCount) / 10 : 0,
      };
    });

    let totalTrophiesFromChecklist = 0;
    const columns = current.columns.map((c) => {
      let cc = 0;
      let cf = 0;
      current.rows.forEach((r) => {
        const st = nextMap.get(`${r.id}:${c.id}`) || 'EMPTY';
        if (st === 'DONE') cc++;
        else if (st === 'FAILED') cf++;
      });
      const dayScore = computeDayScore(rowCount, cc, cf);
      totalTrophiesFromChecklist += dayScore;
      return {
        ...c,
        checkedCount: cc,
        failedCount: cf,
        totalCount: rowCount,
        completionPercentage: rowCount > 0 ? Math.round((cc * 1000) / rowCount) / 10 : 0,
        dayTrophyScore: dayScore,
      };
    });

    return {
      ...current,
      totalBoxes,
      checkedBoxes,
      failedBoxes,
      completionPercentage: totalBoxes > 0 ? Math.round((checkedBoxes * 1000) / totalBoxes) / 10 : 0,
      totalTrophiesFromChecklist,
      rows,
      columns,
    };
  };

  const applyCellState = (rowId: string, columnId: string, targetState: ChecklistCellState) => {
    if (!checklist) return;
    const key = `${rowId}:${columnId}`;
    const prevState: ChecklistCellState = stateMap.get(key) || 'EMPTY';
    if (prevState === targetState) return;

    const version = (cellVersionRef.current.get(key) || 0) + 1;
    cellVersionRef.current.set(key, version);

    // Optimistic update
    const nextMap = new Map(stateMap);
    if (targetState === 'EMPTY') nextMap.delete(key);
    else nextMap.set(key, targetState);
    setStateMap(nextMap);
    setChecklist((prev) => (prev ? recalcStats(prev, nextMap) : prev));

    // Serialize API calls per cell
    const previousPromise = cellQueueRef.current.get(key) || Promise.resolve();
    const currentPromise = previousPromise.then(async () => {
      try {
        const res = await checklistApi.toggleCell(checklist.id, rowId, columnId, targetState);
        if (cellVersionRef.current.get(key) === version) {
          setChecklist((prev) => {
            if (!prev) return prev;
            const nextColumns = prev.columns.map((c) =>
              c.id === columnId
                ? {
                    ...c,
                    checkedCount: res.columnCheckedCount,
                    failedCount: res.columnFailedCount,
                    completionPercentage: res.columnCompletionPercentage,
                    dayTrophyScore: res.columnDayScore,
                  }
                : c
            );
            const sumScore = nextColumns.reduce((acc, col) => acc + col.dayTrophyScore, 0);
            return {
              ...prev,
              totalBoxes: res.totalBoxes,
              checkedBoxes: res.checkedBoxes,
              failedBoxes: res.failedBoxes,
              completionPercentage: res.completionPercentage,
              totalTrophiesFromChecklist: sumScore,
              rows: prev.rows.map((r) =>
                r.id === rowId
                  ? {
                      ...r,
                      checkedCount: res.rowCheckedCount,
                      failedCount: res.rowFailedCount,
                      completionPercentage: res.rowCompletionPercentage,
                    }
                  : r
              ),
              columns: nextColumns,
            };
          });
        }
        handleAward(res.trophyAward);
      } catch (err) {
        if (cellVersionRef.current.get(key) === version) {
          setStateMap((currMap) => {
            const reverted = new Map(currMap);
            if (prevState === 'EMPTY') reverted.delete(key);
            else reverted.set(key, prevState);
            setChecklist((prevCl) => (prevCl ? recalcStats(prevCl, reverted) : prevCl));
            return reverted;
          });
          toast.error(getApiErrorMessage(err, 'Could not save cell state.'));
        }
      }
    });
    cellQueueRef.current.set(key, currentPromise);
  };

  const handleCycleCell = (rowId: string, columnId: string) => {
    const current = stateMap.get(`${rowId}:${columnId}`) || 'EMPTY';
    applyCellState(rowId, columnId, nextCellState(current));
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checklist || !editTitle.trim()) return;
    try {
      await checklistApi.updateMeta(checklist.id, {
        title: editTitle.trim(),
        description: editDesc.trim() || undefined,
        category: editCat.trim() || undefined,
      });
      setChecklist((prev) =>
        prev
          ? {
              ...prev,
              title: editTitle.trim(),
              description: editDesc.trim() || undefined,
              category: editCat.trim() || undefined,
            }
          : prev
      );
      toast.success('Checklist details saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleUpdateDateRange = async (confirmDataLoss = false) => {
    if (!checklist) return;
    try {
      const updated = await checklistApi.updateDateRange(checklist.id, {
        startDate: editStart,
        endDate: editEnd,
        regenerateDateColumns: checklist.columnMode === 'DATES',
        confirmDataLoss,
      });
      hydrateChecklist(updated);
      toast.success('Date range updated while preserving matching records.');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 409 && !confirmDataLoss) {
        setConfirmState({
          title: 'Confirm date range change',
          description: getApiErrorMessage(err),
          confirmLabel: 'Update anyway',
          onConfirm: () => handleUpdateDateRange(true),
        });
      } else {
        toast.error(getApiErrorMessage(err));
      }
    }
  };

  const handleAddRow = async () => {
    if (!checklist || !newRowLabel.trim()) return;
    try {
      const updated = await checklistApi.addRow(checklist.id, newRowLabel.trim());
      hydrateChecklist(updated);
      setNewRowLabel('');
      toast.success('Row added.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleRenameRow = async (rowId: string) => {
    if (!checklist) return;
    const label = (rowDrafts[rowId] || '').trim();
    if (!label) return;
    try {
      const updated = await checklistApi.updateRow(checklist.id, rowId, label);
      hydrateChecklist(updated);
      toast.success('Row renamed — saved marks preserved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeleteRow = async (rowId: string, confirmDataLoss = false) => {
    if (!checklist) return;
    try {
      const updated = await checklistApi.deleteRow(checklist.id, rowId, confirmDataLoss);
      hydrateChecklist(updated);
      toast.success('Row removed.');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 409 && !confirmDataLoss) {
        setConfirmState({
          title: 'Remove row with ticked records?',
          description: getApiErrorMessage(err),
          confirmLabel: 'Remove row',
          onConfirm: () => handleDeleteRow(rowId, true),
        });
      } else {
        toast.error(getApiErrorMessage(err));
      }
    }
  };

  const handleAddColumn = async () => {
    if (!checklist || !newColLabel.trim()) return;
    try {
      const updated = await checklistApi.addColumn(checklist.id, newColLabel.trim(), newColDate || undefined);
      hydrateChecklist(updated);
      setNewColLabel('');
      setNewColDate('');
      toast.success('Column added.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleRenameColumn = async (colId: string) => {
    if (!checklist) return;
    const label = (colDrafts[colId] || '').trim();
    if (!label) return;
    try {
      const updated = await checklistApi.updateColumn(checklist.id, colId, label);
      hydrateChecklist(updated);
      toast.success('Column renamed — saved marks preserved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeleteColumn = async (colId: string, confirmDataLoss = false) => {
    if (!checklist) return;
    try {
      const updated = await checklistApi.deleteColumn(checklist.id, colId, confirmDataLoss);
      hydrateChecklist(updated);
      toast.success('Column removed.');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 409 && !confirmDataLoss) {
        setConfirmState({
          title: 'Remove column with ticked records?',
          description: getApiErrorMessage(err),
          confirmLabel: 'Remove column',
          onConfirm: () => handleDeleteColumn(colId, true),
        });
      } else {
        toast.error(getApiErrorMessage(err));
      }
    }
  };

  const handleArchiveToggle = async () => {
    if (!checklist) return;
    try {
      const updated = await checklistApi.setArchived(checklist.id, !checklist.archived);
      setChecklist((prev) =>
        prev ? { ...prev, archived: updated.archived, archivedAt: updated.archivedAt } : prev
      );
      toast.success(updated.archived ? 'Checklist archived.' : 'Checklist restored.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleExportCsv = async () => {
    if (!checklist) return;
    const safeName = checklist.title.toLowerCase().replace(/[^a-z0-9-_]+/g, '_') || 'checklist';
    try {
      await checklistApi.exportCsv(checklist.id, safeName);
      toast.success('CSV exported successfully.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not export CSV.'));
    }
  };

  const handleExportPdf = () => {
    if (!checklist) return;
    try {
      const withLatestCells: ChecklistDetail = {
        ...checklist,
        cells: Array.from(stateMap.entries()).map(([key, st]) => {
          const [rowId, columnId] = key.split(':');
          return {
            rowId,
            columnId,
            checked: st === 'DONE',
            state: st,
            updatedAt: new Date().toISOString(),
          };
        }),
      };
      exportChecklistToPdf(withLatestCells);
      toast.success('PDF downloaded.');
    } catch {
      toast.error('Failed to generate PDF.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading checklist grid..." />;

  if (error || !checklist) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm font-medium text-danger">{error || 'Checklist not found.'}</p>
        <Link to="/checklists" className="btn-secondary mt-4">
          Back to Checklists
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="no-print flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div className="flex items-start gap-3">
          <Link to="/checklists" className="btn-secondary mt-0.5 !px-3 !py-2">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-ink">{checklist.title}</h1>
              {checklist.category && (
                <span className="rounded-full border border-teal/30 bg-teal/10 px-2.5 py-0.5 text-xs font-semibold text-teal">
                  {checklist.category}
                </span>
              )}
              {checklist.archived && (
                <span className="rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-warning">
                  Archived
                </span>
              )}
            </div>
            <p className="mt-1 flex items-center gap-2 text-xs text-ink-muted">
              <Calendar className="h-3.5 w-3.5" />
              {formatDisplayDate(checklist.startDate)} – {formatDisplayDate(checklist.endDate)}
              {checklist.description && <span>• {checklist.description}</span>}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setStructureOpen(true)} className="btn-secondary !px-3.5 !py-2">
            <Settings2 className="h-4 w-4" />
            Edit Grid
          </button>
          <button onClick={handleExportPdf} className="btn-secondary !px-3.5 !py-2">
            <Download className="h-4 w-4" />
            PDF
          </button>
          <button onClick={handleExportCsv} className="btn-secondary !px-3.5 !py-2">
            <FileSpreadsheet className="h-4 w-4" />
            CSV
          </button>
          <button onClick={() => window.print()} className="btn-secondary !px-3.5 !py-2">
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button onClick={handleArchiveToggle} className="btn-ghost" title="Archive or restore">
            {checklist.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Print-only Header */}
      <div className="print-only hidden pb-3">
        <h1 className="text-xl font-bold">{checklist.title}</h1>
        <p className="text-xs">
          {checklist.startDate} to {checklist.endDate} — Done: {checklist.checkedBoxes}/
          {checklist.totalBoxes} ({checklist.completionPercentage}%) • Missed: {checklist.failedBoxes}
        </p>
      </div>

      {/* Progress & Legend Strip */}
      <div className="no-print card flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Done (✓)</p>
            <p className="text-xl font-bold text-success">
              {checklist.checkedBoxes}{' '}
              <span className="text-xs font-normal text-ink-muted">/ {checklist.totalBoxes}</span>
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Missed (✕)</p>
            <p className="text-xl font-bold text-danger">{checklist.failedBoxes}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Net Trophies</p>
            <p
              className={`flex items-center gap-1 text-xl font-bold ${
                checklist.totalTrophiesFromChecklist >= 0 ? 'text-gold' : 'text-danger'
              }`}
            >
              <Trophy className="h-4 w-4" />
              {checklist.totalTrophiesFromChecklist > 0
                ? `+${checklist.totalTrophiesFromChecklist}`
                : checklist.totalTrophiesFromChecklist}
            </p>
          </div>
          <span className="rounded-xl bg-primary-soft px-3 py-1.5 text-sm font-bold text-primary">
            {checklist.completionPercentage}%
          </span>
        </div>

        <div className="w-full space-y-2 lg:max-w-md">
          <ProgressBar value={checklist.completionPercentage} heightClass="h-2.5" />
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
            <span className="font-semibold text-ink">Click cell to cycle:</span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-border-strong bg-surface-input" />
              Empty
            </span>
            <span className="inline-flex items-center gap-1 text-success">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-success text-white">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              Done
            </span>
            <span className="inline-flex items-center gap-1 text-danger">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-danger text-white">
                <X className="h-2.5 w-2.5 stroke-[3]" />
              </span>
              Failed
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Checklist Grid */}
      <div className="card print-card overflow-hidden">
        <div className="print-grid-wrapper max-h-[68vh] overflow-auto">
          <table className="print-table w-full border-collapse text-left">
            <thead className="sticky top-0 z-20 bg-surface-muted">
              <tr>
                <th className="sticky left-0 z-30 min-w-[180px] border-b border-r border-border bg-surface-muted px-4 py-3 text-xs font-bold uppercase tracking-wide text-ink">
                  Habit / Item
                </th>
                {checklist.columns.map((col) => {
                  const isToday = col.columnDate === todayIso;
                  return (
                    <th
                      key={col.id}
                      className={`min-w-[44px] border-b border-r border-border px-1 py-2 text-center text-[11px] font-semibold ${
                        isToday ? 'bg-primary-soft text-primary' : 'text-ink-muted'
                      }`}
                      title={`${col.columnDate || col.label} • Day score: ${
                        col.dayTrophyScore > 0 ? `+${col.dayTrophyScore}` : col.dayTrophyScore
                      } trophies`}
                    >
                      <div>{col.label}</div>
                      {isToday && <div className="no-print text-[8px] font-bold uppercase text-primary">Today</div>}
                      {col.dayTrophyScore !== 0 && (
                        <div
                          className={`no-print mt-0.5 rounded-full px-1 py-0 text-[9px] font-bold ${
                            col.dayTrophyScore > 0
                              ? 'bg-gold/15 text-gold'
                              : 'bg-danger/15 text-danger'
                          }`}
                        >
                          {col.dayTrophyScore > 0 ? `+${col.dayTrophyScore}` : col.dayTrophyScore}
                        </div>
                      )}
                    </th>
                  );
                })}
                <th className="min-w-[88px] border-b border-border bg-surface-muted px-3 py-2.5 text-center text-xs font-bold text-ink">
                  Done / ✕
                </th>
              </tr>
            </thead>
            <tbody>
              {checklist.rows.map((row, rowIndex) => (
                <tr
                  key={row.id}
                  className={rowIndex % 2 === 0 ? 'bg-surface' : 'bg-surface-muted/25'}
                >
                  <td className="sticky left-0 z-10 border-b border-r border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink">
                    <span className="block truncate">{row.label}</span>
                  </td>
                  {checklist.columns.map((col) => {
                    const key = `${row.id}:${col.id}`;
                    const cellState: ChecklistCellState = stateMap.get(key) || 'EMPTY';
                    const isToday = col.columnDate === todayIso;
                    return (
                      <td
                        key={col.id}
                        className={`border-b border-r border-border p-1 text-center ${
                          cellState === 'DONE'
                            ? 'print-checked'
                            : cellState === 'FAILED'
                            ? 'print-failed'
                            : ''
                        } ${isToday ? 'bg-primary-soft/30' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => handleCycleCell(row.id, col.id)}
                          aria-label={`${row.label} - ${col.columnDate || col.label}: ${cellState}`}
                          title={
                            cellState === 'EMPTY'
                              ? 'Click to mark Done (✓)'
                              : cellState === 'DONE'
                              ? 'Done (✓) — click to mark Failed (✕)'
                              : 'Failed (✕) — click to clear'
                          }
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-lg border transition-all duration-100 focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-90 ${
                            cellState === 'DONE'
                              ? 'border-success bg-gradient-to-br from-success to-primary text-white shadow-sm'
                              : cellState === 'FAILED'
                              ? 'border-danger bg-danger/15 text-danger hover:bg-danger/25'
                              : 'border-border-strong bg-surface-input hover:border-primary/70 hover:bg-primary-soft/50'
                          }`}
                        >
                          {cellState === 'DONE' && <Check className="h-4 w-4 stroke-[3]" />}
                          {cellState === 'FAILED' && <X className="h-4 w-4 stroke-[3]" />}
                        </button>
                      </td>
                    );
                  })}
                  <td className="border-b border-border px-2 py-2 text-center text-xs font-semibold text-ink-muted">
                    <div>
                      <span className="text-success">{row.checkedCount}</span>
                      {' / '}
                      <span className="text-danger">{row.failedCount}</span>
                    </div>
                    <div className="text-[10px] font-bold text-primary">{row.completionPercentage}%</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Structure Modal */}
      <Modal
        open={structureOpen}
        onClose={() => setStructureOpen(false)}
        title="Edit Checklist Structure"
        subtitle="Renaming or extending preserves all existing ✓ and ✕ records."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-6">
          <form onSubmit={handleSaveMeta} className="space-y-3 rounded-xl border border-border p-4">
            <h3 className="text-sm font-semibold text-ink">Title, Category &amp; Description</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Checklist title"
                className="input-field"
              />
              <input
                type="text"
                value={editCat}
                onChange={(e) => setEditCat(e.target.value)}
                placeholder="Category (optional)"
                className="input-field"
              />
            </div>
            <textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              placeholder="Description"
              className="input-field min-h-[60px]"
            />
            <button type="submit" className="btn-primary !py-2 !text-xs">
              <Pencil className="h-3.5 w-3.5" /> Save Details
            </button>
          </form>

          <div className="space-y-3 rounded-xl border border-border p-4">
            <h3 className="text-sm font-semibold text-ink">Date Range</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs text-ink-muted">Start date</label>
                <input
                  type="date"
                  value={editStart}
                  onChange={(e) => setEditStart(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ink-muted">End date</label>
                <input
                  type="date"
                  value={editEnd}
                  onChange={(e) => setEditEnd(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
            <p className="text-xs text-ink-subtle">
              Overlapping dates keep all existing marks. You will be asked to confirm if shrinking removes marked cells.
            </p>
            <button onClick={() => handleUpdateDateRange(false)} className="btn-secondary !py-2 !text-xs">
              Update Date Range
            </button>
          </div>

          <div className="space-y-3 rounded-xl border border-border p-4">
            <h3 className="text-sm font-semibold text-ink">Rows ({checklist.rows.length})</h3>
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
              {checklist.rows.map((r) => (
                <div key={r.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={rowDrafts[r.id] ?? r.label}
                    onChange={(e) => setRowDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))}
                    className="input-field !py-1.5"
                  />
                  <button
                    onClick={() => handleRenameRow(r.id)}
                    className="btn-secondary !px-3 !py-1.5 !text-xs"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => handleDeleteRow(r.id, false)}
                    className="rounded-lg p-1.5 text-ink-subtle hover:bg-danger/10 hover:text-danger"
                    title={`Delete row (${r.checkedCount} done)`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 border-t border-border pt-3">
              <input
                type="text"
                value={newRowLabel}
                onChange={(e) => setNewRowLabel(e.target.value)}
                placeholder="New row name..."
                className="input-field !py-1.5"
              />
              <button onClick={handleAddRow} className="btn-primary !px-3 !py-1.5 !text-xs">
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border p-4">
            <h3 className="text-sm font-semibold text-ink">Columns ({checklist.columns.length})</h3>
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {checklist.columns.map((c) => (
                <div key={c.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={colDrafts[c.id] ?? c.label}
                    onChange={(e) => setColDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))}
                    className="input-field !py-1.5"
                  />
                  <span className="hidden w-24 text-xs text-ink-subtle sm:inline">
                    {c.columnDate || 'Custom'}
                  </span>
                  <button
                    onClick={() => handleRenameColumn(c.id)}
                    className="btn-secondary !px-3 !py-1.5 !text-xs"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => handleDeleteColumn(c.id, false)}
                    className="rounded-lg p-1.5 text-ink-subtle hover:bg-danger/10 hover:text-danger"
                    title={`Delete column (${c.checkedCount} done)`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
              <input
                type="text"
                value={newColLabel}
                onChange={(e) => setNewColLabel(e.target.value)}
                placeholder="New column label..."
                className="input-field flex-1 !py-1.5"
              />
              <input
                type="date"
                value={newColDate}
                onChange={(e) => setNewColDate(e.target.value)}
                className="input-field !w-40 !py-1.5"
                title="Optional date"
              />
              <button onClick={handleAddColumn} className="btn-primary !px-3 !py-1.5 !text-xs">
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <button
              onClick={() => {
                setStructureOpen(false);
                setConfirmState({
                  title: 'Delete entire checklist?',
                  description: `"${checklist.title}" and all marked records will be permanently removed.`,
                  confirmLabel: 'Delete checklist',
                  onConfirm: async () => {
                    await checklistApi.remove(checklist.id);
                    toast.success('Checklist deleted.');
                    navigate('/checklists');
                  },
                });
              }}
              className="btn-ghost !text-xs !text-danger"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete checklist
            </button>
            <button onClick={() => setStructureOpen(false)} className="btn-secondary !py-2 !text-xs">
              Done
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        loading={confirmLoading}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          try {
            await confirmState.onConfirm();
            setConfirmState(null);
          } finally {
            setConfirmLoading(false);
          }
        }}
      />
    </div>
  );
}
