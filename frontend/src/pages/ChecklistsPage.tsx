import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, Calendar, Grid3X3, Plus, Trash2 } from 'lucide-react';
import { checklistApi } from '../services/api';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { ChecklistSummary } from '../types';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { ProgressBar } from '../components/ui/ProgressBar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatDisplayDate } from '../utils/date';

export function ChecklistsPage() {
  const toast = useToast();
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [checklists, setChecklists] = useState<ChecklistSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<ChecklistSummary | null>(null);

  const loadChecklists = useCallback(async () => {
    setLoading(true);
    try {
      const data = await checklistApi.list(tab === 'archived');
      setChecklists(data);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not load your checklists.'));
    } finally {
      setLoading(false);
    }
  }, [tab, toast]);

  useEffect(() => {
    loadChecklists();
  }, [loadChecklists]);

  const handleToggleArchive = async (cl: ChecklistSummary) => {
    try {
      await checklistApi.setArchived(cl.id, !cl.archived);
      toast.success(cl.archived ? `"${cl.title}" restored.` : `"${cl.title}" archived safely.`);
      await loadChecklists();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    try {
      await checklistApi.remove(deleting.id);
      toast.success('Checklist permanently deleted.');
      setDeleting(null);
      await loadChecklists();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Checklist Studio</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Design custom printable habit trackers and keep every ticked box saved across the year.
          </p>
        </div>
        <Link to="/checklists/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Generate New Checklist
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          onClick={() => setTab('active')}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            tab === 'active'
              ? 'bg-primary-soft text-primary'
              : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
          }`}
        >
          Active Checklists
        </button>
        <button
          onClick={() => setTab('archived')}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            tab === 'archived'
              ? 'bg-primary-soft text-primary'
              : 'text-ink-muted hover:bg-surface-muted hover:text-ink'
          }`}
        >
          Archived History
        </button>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading checklists..." />
      ) : checklists.length === 0 ? (
        <EmptyState
          icon={<Grid3X3 className="h-6 w-6" />}
          title={tab === 'active' ? 'No active checklists yet' : 'No archived checklists'}
          description={
            tab === 'active'
              ? 'Build a custom checklist with your own rows, columns, and date range—like a monthly habit tracker PDF, but fully interactive.'
              : 'Old or completed checklists you archive will stay safely preserved here forever.'
          }
          action={
            tab === 'active' ? (
              <Link to="/checklists/new" className="btn-primary">
                <Plus className="h-4 w-4" />
                Create Your First Checklist
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {checklists.map((cl) => (
            <div key={cl.id} className="card flex flex-col justify-between p-5 transition-colors hover:border-border-strong">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/checklists/${cl.id}`}
                      className="block truncate text-base font-bold text-ink hover:text-primary"
                    >
                      {cl.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                      {cl.category && (
                        <span className="rounded-full bg-surface-muted px-2 py-0.5 font-medium text-ink-muted">
                          {cl.category}
                        </span>
                      )}
                      <span>
                        {cl.rowCount} rows × {cl.columnCount} cols
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-xl bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary">
                    {cl.completionPercentage}%
                  </span>
                </div>

                {cl.description && (
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {cl.description}
                  </p>
                )}

                <div className="mt-4 flex items-center gap-1.5 text-xs text-ink-subtle">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    {formatDisplayDate(cl.startDate)} – {formatDisplayDate(cl.endDate)}
                  </span>
                </div>

                <ProgressBar value={cl.completionPercentage} className="mt-3" heightClass="h-2.5" />
                <p className="mt-1.5 text-xs font-medium text-ink-muted">
                  {cl.checkedBoxes} of {cl.totalBoxes} boxes completed
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-border pt-3.5">
                <Link to={`/checklists/${cl.id}`} className="btn-primary !px-3.5 !py-2 !text-xs">
                  Open Grid
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleArchive(cl)}
                    className="rounded-lg p-2 text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink"
                    title={cl.archived ? 'Restore checklist' : 'Archive checklist'}
                    aria-label={cl.archived ? 'Restore checklist' : 'Archive checklist'}
                  >
                    {cl.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                  </button>
                  <button
                    onClick={() => setDeleting(cl)}
                    className="rounded-lg p-2 text-ink-subtle transition-colors hover:bg-danger/10 hover:text-danger"
                    title="Delete checklist"
                    aria-label="Delete checklist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete checklist permanently?"
        description={`"${deleting?.title}" has ${deleting?.checkedBoxes ?? 0} ticked record(s). Deleting it cannot be undone. Consider archiving it instead to preserve your history.`}
        confirmLabel="Delete permanently"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
