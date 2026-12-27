import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, CheckSquare, Plus, Search, Tag, X } from 'lucide-react';
import { categoryApi, taskApi } from '../services/api';
import { getApiErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useGame } from '../context/GameContext';
import type { Category, Task, TaskPayload, TaskPriority, TaskStatus, TaskView } from '../types';
import { TaskCard } from '../components/tasks/TaskCard';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { formatDisplayDate, getLocalToday } from '../utils/date';

const VIEW_TABS: { id: TaskView; label: string }[] = [
  { id: 'TODAY', label: 'Today' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'ALL', label: 'All Tasks' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'IN_PROGRESS', label: 'In Progress' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'OVERDUE', label: 'Overdue' },
];

export function TasksPage() {
  const { user } = useAuth();
  const { handleAward } = useGame();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialView = (searchParams.get('view') as TaskView) || user?.preferences?.defaultTaskView || 'TODAY';
  const [activeView, setActiveView] = useState<TaskView>(initialView);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState('dueDate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showQuickCat, setShowQuickCat] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [taskList, catList] = await Promise.all([
        taskApi.list({
          view: activeView,
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
          categoryId: categoryFilter || undefined,
          date: dateFilter || undefined,
          sortBy,
          sortDir,
        }),
        categoryApi.list(),
      ]);
      setTasks(taskList);
      setCategories(catList);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [activeView, search, statusFilter, priorityFilter, categoryFilter, dateFilter, sortBy, sortDir, toast]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, search ? 220 : 0);
    return () => window.clearTimeout(timer);
  }, [loadData, search]);

  const handleViewChange = (view: TaskView) => {
    setActiveView(view);
    setSearchParams({ view });
  };

  const handleSaveTask = async (payload: TaskPayload, taskId?: string) => {
    if (taskId) {
      await taskApi.update(taskId, payload);
      toast.success('Task updated.');
    } else {
      await taskApi.create(payload);
      toast.success('Task created.');
    }
    await loadData();
  };

  const handleStatusChange = async (task: Task, nextStatus: TaskStatus) => {
    try {
      const res = await taskApi.updateStatus(task.id, nextStatus);
      handleAward(res.trophyAward);
      if (res.nextRecurringTask) {
        toast.success(
          `Completed! Next recurring task scheduled for ${formatDisplayDate(res.nextRecurringTask.dueDate)}.`
        );
      } else {
        toast.success(
          nextStatus === 'COMPLETED'
            ? res.trophyAward && res.trophyAward.delta > 0
              ? `Task completed! +${res.trophyAward.delta} trophies earned!`
              : 'Task marked completed.'
            : nextStatus === 'IN_PROGRESS'
            ? 'Task moved to In Progress.'
            : 'Task reopened.'
        );
      }
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    try {
      const updated = await taskApi.toggleSubtask(taskId, subtaskId);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? { ...t, subtasks: t.subtasks.map((s) => (s.id === subtaskId ? updated : s)) }
            : t
        )
      );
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
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleQuickCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    try {
      const palette = ['#5F7D4E', '#7F9C72', '#4B7485', '#B07D3A', '#8D6B94', '#A66253'];
      const color = palette[categories.length % palette.length];
      await categoryApi.create({ name: trimmed, color });
      setNewCategoryName('');
      setShowQuickCat(false);
      toast.success(`Category "${trimmed}" added.`);
      await loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const hasFilters = Boolean(search || statusFilter || priorityFilter || categoryFilter || dateFilter);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setCategoryFilter('');
    setDateFilter('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Todo List</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Organize your daily priorities, subtasks, deadlines, and recurring tasks.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button onClick={() => setShowQuickCat((v) => !v)} className="btn-secondary">
            <Tag className="h-4 w-4" />
            Category
          </button>
          <button
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>
      </div>

      {/* Quick Category Creator */}
      {showQuickCat && (
        <form onSubmit={handleQuickCreateCategory} className="card flex flex-wrap items-center gap-3 p-4">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="New category name (e.g., DSA, Gym, Work)"
            className="input-field max-w-xs"
            maxLength={60}
            autoFocus
          />
          <button type="submit" className="btn-primary !py-2">
            Add Category
          </button>
          <button type="button" onClick={() => setShowQuickCat(false)} className="btn-ghost">
            Cancel
          </button>
        </form>
      )}

      {/* View Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {VIEW_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleViewChange(tab.id)}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
              activeView === tab.id
                ? 'bg-primary text-primary-fg shadow-soft'
                : 'border border-border bg-surface text-ink-muted hover:bg-surface-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search, Filters & Sort Bar */}
      <div className="card space-y-3 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="input-field pl-10"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | '')}
            className="input-field md:col-span-2"
            aria-label="Filter by priority"
          >
            <option value="">All priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TaskStatus | '')}
            className="input-field md:col-span-2"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field md:col-span-2"
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="input-field md:col-span-2"
            aria-label="Filter by date"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span>
              {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} shown
            </span>
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2 py-1 font-medium text-ink hover:text-primary"
              >
                <X className="h-3 w-3" /> Clear filters
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-subtle">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-border bg-surface-input px-2.5 py-1.5 text-xs font-medium text-ink focus:border-primary focus:outline-none"
            >
              <option value="dueDate">Due date</option>
              <option value="priority">Priority</option>
              <option value="createdAt">Creation date</option>
              <option value="title">Title</option>
            </select>
            <button
              type="button"
              onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-input px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
              title="Toggle sort direction"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortDir === 'asc' ? 'Asc' : 'Desc'}
            </button>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      {loading ? (
        <LoadingSpinner label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title={hasFilters ? 'No tasks match your filters' : 'No tasks in this view yet'}
          description={
            hasFilters
              ? 'Try clearing or adjusting your search and filter criteria.'
              : 'Create a task to start building momentum today.'
          }
          action={
            hasFilters ? (
              <button onClick={clearFilters} className="btn-secondary">
                Clear filters
              </button>
            ) : (
              <button
                onClick={() => {
                  setEditingTask(null);
                  setModalOpen(true);
                }}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" />
                Add Task
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onStatusChange={handleStatusChange}
              onToggleSubtask={handleToggleSubtask}
              onEdit={(t) => {
                setEditingTask(t);
                setModalOpen(true);
              }}
              onDelete={setDeletingTask}
            />
          ))}
        </div>
      )}

      <TaskFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
        categories={categories}
        editingTask={editingTask}
        defaultDate={activeView === 'TODAY' ? getLocalToday() : dateFilter || getLocalToday()}
      />

      <ConfirmDialog
        open={!!deletingTask}
        title="Delete task?"
        description={`"${deletingTask?.title}" and all of its subtasks will be permanently removed from your account.`}
        confirmLabel="Delete task"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTask(null)}
      />
    </div>
  );
}
