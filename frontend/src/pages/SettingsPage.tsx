import { useCallback, useEffect, useState } from 'react';
import { Download, Moon, Plus, Sun, Tag, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { backupApi, categoryApi } from '../services/api';
import { getApiErrorMessage } from '../api/client';
import type { Category, TaskView, ThemeMode, WeekStartDay } from '../types';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

const CATEGORY_COLORS = ['#5F7D4E', '#7F9C72', '#4B7485', '#B07D3A', '#8D6B94', '#A66253', '#4E7A72'];

export function SettingsPage() {
  const { user, theme, setTheme, updatePreferences } = useAuth();
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(CATEGORY_COLORS[0]);
  const [deletingCat, setDeletingCat] = useState<Category | null>(null);
  const [exporting, setExporting] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await categoryApi.list());
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }, [toast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleThemeSelect = async (next: ThemeMode) => {
    try {
      await setTheme(next);
      toast.success(`${next === 'DARK' ? 'Dark' : 'Light'} mode saved to your account.`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleWeekStartChange = async (weekStartsOn: WeekStartDay) => {
    try {
      await updatePreferences({ weekStartsOn });
      toast.success('Calendar week start updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDefaultViewChange = async (defaultTaskView: TaskView) => {
    try {
      await updatePreferences({ defaultTaskView });
      toast.success('Default todo view updated.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    try {
      await categoryApi.create({ name: trimmed, color: newCatColor });
      setNewCatName('');
      toast.success(`Category "${trimmed}" added.`);
      await loadCategories();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeleteCategory = async () => {
    if (!deletingCat) return;
    try {
      await categoryApi.remove(deletingCat.id);
      toast.success('Category deleted.');
      setDeletingCat(null);
      await loadCategories();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDownloadBackup = async () => {
    setExporting(true);
    try {
      await backupApi.downloadJson();
      toast.success('Full personal data backup downloaded.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not export backup.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Manage your appearance, preferences, task categories, and personal data backups.
        </p>
      </div>

      {/* Account Info */}
      <div className="card p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <User className="h-4 w-4 text-primary" />
          Account
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">Full name</p>
            <p className="mt-1 text-sm font-semibold text-ink">{user?.fullName}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-subtle">Email</p>
            <p className="mt-1 text-sm font-semibold text-ink">{user?.email}</p>
          </div>
        </div>
      </div>

      {/* Appearance & Preferences */}
      <div className="card space-y-5 p-6">
        <h2 className="text-base font-semibold text-ink">Appearance &amp; Workspace</h2>

        <div>
          <p className="mb-2 text-sm font-medium text-ink">Color Theme (stored in PostgreSQL)</p>
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            <button
              onClick={() => handleThemeSelect('LIGHT')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                theme === 'LIGHT'
                  ? 'border-primary bg-primary-soft text-primary'
                  : 'border-border bg-surface-input text-ink-muted hover:border-border-strong'
              }`}
            >
              <Sun className="h-4 w-4" /> Light Pistachio
            </button>
            <button
              onClick={() => handleThemeSelect('DARK')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                theme === 'DARK'
                  ? 'border-primary bg-primary-soft text-primary'
                  : 'border-border bg-surface-input text-ink-muted hover:border-border-strong'
              }`}
            >
              <Moon className="h-4 w-4" /> Dark Forest
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">Calendar week starts on</label>
            <select
              value={user?.preferences?.weekStartsOn || 'MONDAY'}
              onChange={(e) => handleWeekStartChange(e.target.value as WeekStartDay)}
              className="input-field"
            >
              <option value="MONDAY">Monday</option>
              <option value="SUNDAY">Sunday</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">Default Todo List view</label>
            <select
              value={user?.preferences?.defaultTaskView || 'TODAY'}
              onChange={(e) => handleDefaultViewChange(e.target.value as TaskView)}
              className="input-field"
            >
              <option value="TODAY">Today&apos;s Tasks</option>
              <option value="UPCOMING">Upcoming Tasks</option>
              <option value="ALL">All Tasks</option>
              <option value="PENDING">Pending Tasks</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="OVERDUE">Overdue Tasks</option>
            </select>
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="card space-y-4 p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <Tag className="h-4 w-4 text-primary" />
          Task Categories
        </h2>

        <form onSubmit={handleAddCategory} className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Add category (e.g., Learning, Fitness)"
            className="input-field max-w-xs"
            maxLength={60}
          />
          <div className="flex items-center gap-1.5">
            {CATEGORY_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setNewCatColor(color)}
                className={`h-6 w-6 rounded-full border-2 transition-transform ${
                  newCatColor === color ? 'scale-110 border-ink' : 'border-transparent'
                }`}
                style={{ backgroundColor: color }}
                aria-label={`Select color ${color}`}
              />
            ))}
          </div>
          <button type="submit" className="btn-primary !py-2">
            <Plus className="h-4 w-4" /> Add
          </button>
        </form>

        {categories.length === 0 ? (
          <p className="text-xs text-ink-subtle">No categories created yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2 pt-1">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-muted/50 px-3 py-1.5 text-sm font-medium text-ink"
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                <span>{cat.name}</span>
                <button
                  onClick={() => setDeletingCat(cat)}
                  className="ml-1 rounded p-0.5 text-ink-subtle hover:text-danger"
                  aria-label={`Delete ${cat.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Data Backup & Long-Term Reliability */}
      <div className="card space-y-4 p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-ink">Personal Data Backup</h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Download a complete JSON snapshot of your tasks, subtasks, categories, checklists, and history.
            </p>
          </div>
          <button onClick={handleDownloadBackup} disabled={exporting} className="btn-primary shrink-0">
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Download JSON Backup'}
          </button>
        </div>

        <div className="rounded-xl border border-border bg-surface-muted/40 p-4 text-xs leading-relaxed text-ink-muted">
          <p className="font-semibold text-ink">PostgreSQL Backup Command (Windows PowerShell):</p>
          <code className="mt-1.5 block overflow-x-auto rounded-lg bg-surface px-3 py-2 font-mono text-[11px] text-ink">
            &quot;C:\Program Files\PostgreSQL\17\bin\pg_dump.exe&quot; -h localhost -p 5433 -U postgres -F c -f mydaily.backup mydaily
          </code>
          <p className="mt-2">See the project README for complete restore instructions.</p>
        </div>
      </div>

      <ConfirmDialog
        open={!!deletingCat}
        title="Delete category?"
        description={`Removing "${deletingCat?.name}" will unlink it from any tasks using it. Your tasks will not be deleted.`}
        confirmLabel="Delete category"
        onConfirm={handleDeleteCategory}
        onCancel={() => setDeletingCat(null)}
      />
    </div>
  );
}
