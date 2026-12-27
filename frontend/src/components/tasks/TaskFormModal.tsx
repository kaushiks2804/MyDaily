import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Category, RecurrenceType, Task, TaskPayload, TaskPriority, TaskStatus } from '../../types';
import { Modal } from '../ui/Modal';
import { getLocalToday } from '../../utils/date';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: TaskPayload, taskId?: string) => Promise<void>;
  categories: Category[];
  editingTask?: Task | null;
  defaultDate?: string;
}

interface SubtaskDraft {
  title: string;
  completed: boolean;
}

export function TaskFormModal({
  open,
  onClose,
  onSave,
  categories,
  editingTask,
  defaultDate,
}: TaskFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [status, setStatus] = useState<TaskStatus>('PENDING');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>('NONE');
  const [recurrenceInterval, setRecurrenceInterval] = useState(1);
  const [subtasks, setSubtasks] = useState<SubtaskDraft[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setNewSubtaskTitle('');
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description || '');
      setCategoryId(editingTask.category?.id || '');
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
      setDueDate(editingTask.dueDate || '');
      setDueTime(editingTask.dueTime ? editingTask.dueTime.slice(0, 5) : '');
      setRecurrenceType(editingTask.recurrenceType);
      setRecurrenceInterval(editingTask.recurrenceInterval || 1);
      setSubtasks(
        editingTask.subtasks.map((s) => ({
          title: s.title,
          completed: s.completed,
        }))
      );
    } else {
      setTitle('');
      setDescription('');
      setCategoryId('');
      setPriority('MEDIUM');
      setStatus('PENDING');
      setDueDate(defaultDate ?? getLocalToday());
      setDueTime('');
      setRecurrenceType('NONE');
      setRecurrenceInterval(1);
      setSubtasks([]);
    }
  }, [open, editingTask, defaultDate]);

  const handleAddSubtask = () => {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, { title: trimmed, completed: false }]);
    setNewSubtaskTitle('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Task title is required.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const payload: TaskPayload = {
        title: trimmedTitle,
        description: description.trim() || undefined,
        categoryId: categoryId || null,
        priority,
        status,
        dueDate: dueDate || null,
        dueTime: dueTime || null,
        recurrenceType,
        recurrenceInterval: Math.max(1, Math.min(365, Number(recurrenceInterval) || 1)),
        subtasks: subtasks
          .filter((s) => s.title.trim())
          .map((s, idx) => ({ title: s.title.trim(), completed: s.completed, sortOrder: idx })),
      };
      await onSave(payload, editingTask?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? 'Edit task' : 'Create new task'}
      subtitle="All changes are saved directly to PostgreSQL."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm font-medium text-danger">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-sm font-medium text-ink">Task title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Practice 2 DSA problems"
            className="input-field"
            maxLength={200}
            autoFocus
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-ink">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional notes, links, or details..."
            className="input-field min-h-[84px] resize-y"
            maxLength={5000}
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">Category</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input-field">
              <option value="">None</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="input-field"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="input-field"
            >
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">Due date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">Due time (optional)</label>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">Recurring schedule</label>
            <select
              value={recurrenceType}
              onChange={(e) => setRecurrenceType(e.target.value as RecurrenceType)}
              className="input-field"
            >
              <option value="NONE">Does not repeat</option>
              <option value="DAILY">Daily</option>
              <option value="WEEKDAYS">Weekdays (Mon–Fri)</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
            </select>
          </div>
          {recurrenceType !== 'NONE' && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">Repeat every</label>
              <input
                type="number"
                min={1}
                max={365}
                value={recurrenceInterval}
                onChange={(e) => setRecurrenceInterval(Number(e.target.value))}
                className="input-field"
              />
            </div>
          )}
        </div>

        {/* Subtasks */}
        <div className="rounded-xl border border-border bg-surface-muted/40 p-3.5">
          <p className="mb-2 text-sm font-medium text-ink">Subtasks (optional)</p>
          <div className="space-y-2">
            {subtasks.map((sub, idx) => (
              <div key={idx} className="flex items-center gap-2 rounded-lg bg-surface px-2.5 py-1.5 border border-border">
                <input
                  type="checkbox"
                  checked={sub.completed}
                  onChange={() =>
                    setSubtasks((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, completed: !item.completed } : item))
                    )
                  }
                  className="h-4 w-4 rounded accent-primary"
                />
                <input
                  type="text"
                  value={sub.title}
                  onChange={(e) =>
                    setSubtasks((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                    )
                  }
                  className="flex-1 bg-transparent text-sm text-ink focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSubtasks((prev) => prev.filter((_, i) => i !== idx))}
                  className="rounded p-1 text-ink-subtle hover:text-danger"
                  aria-label="Remove subtask"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubtask();
                }
              }}
              placeholder="Add a subtask step..."
              className="input-field !py-2"
            />
            <button type="button" onClick={handleAddSubtask} className="btn-secondary !px-3 !py-2">
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
          <button type="button" onClick={onClose} disabled={saving} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : editingTask ? 'Save changes' : 'Create task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
