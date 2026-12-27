import { useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Pencil,
  Repeat,
  RotateCcw,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { Task, TaskPriority, TaskStatus } from '../../types';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../ui/Badges';
import { formatDisplayDate, formatTime } from '../../utils/date';

const PRIORITY_TROPHY_MAP: Record<TaskPriority, number> = {
  LOW: 10,
  MEDIUM: 20,
  HIGH: 35,
  URGENT: 50,
};

interface TaskCardProps {
  task: Task;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export function TaskCard({
  task,
  onStatusChange,
  onToggleSubtask,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [popping, setPopping] = useState(false);
  const isCompleted = task.status === 'COMPLETED';
  const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

  const potentialPoints =
    PRIORITY_TROPHY_MAP[task.priority] +
    (task.dueDate && !task.overdue ? 10 : 0) +
    (task.subtasks.length > 0 ? 5 : 0);

  const handleCompleteClick = () => {
    if (!isCompleted) {
      setPopping(true);
      window.setTimeout(() => setPopping(false), 400);
    }
    onStatusChange(task, isCompleted ? 'PENDING' : 'COMPLETED');
  };

  return (
    <div
      className={`card group relative overflow-hidden p-4 transition-all duration-150 ${
        task.overdue
          ? 'border-danger/40 bg-danger/[0.02]'
          : isCompleted
          ? 'border-success/30 bg-success/[0.03] opacity-90'
          : 'hover:border-primary/40 hover:shadow-card'
      }`}
    >
      {/* Subtle left priority accent bar */}
      <div
        className={`absolute bottom-0 left-0 top-0 w-1 ${
          isCompleted
            ? 'bg-success'
            : task.priority === 'URGENT'
            ? 'bg-danger'
            : task.priority === 'HIGH'
            ? 'bg-warning'
            : task.priority === 'MEDIUM'
            ? 'bg-teal'
            : 'bg-secondary'
        }`}
      />

      <div className="flex items-start gap-3.5 pl-1.5">
        {/* Attractive Tactile Complete Button */}
        <button
          type="button"
          onClick={handleCompleteClick}
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border-2 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-90 ${
            isCompleted
              ? 'border-success bg-gradient-to-br from-success to-teal text-white shadow-glow'
              : 'border-border-strong bg-surface-input hover:border-success hover:bg-success/10 hover:scale-105'
          } ${popping ? 'animate-pop-in' : ''}`}
          aria-label={isCompleted ? 'Reopen task' : 'Mark task completed'}
          title={isCompleted ? 'Completed! Click to reopen' : `Complete to earn up to +${potentialPoints} trophies`}
        >
          <Check
            className={`h-4 w-4 stroke-[3] transition-opacity ${
              isCompleted ? 'opacity-100' : 'text-success opacity-0 group-hover:opacity-45'
            }`}
          />
        </button>

        {/* Task Details */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`text-sm font-semibold leading-snug ${
                isCompleted ? 'text-ink-subtle line-through' : 'text-ink'
              }`}
            >
              {task.title}
            </h3>
            <PriorityBadge priority={task.priority} />
            <StatusBadge status={task.status} />
            {task.category && <CategoryBadge name={task.category.name} color={task.category.color} />}
            {task.overdue && (
              <span className="rounded-full border border-danger/30 bg-danger/10 px-2 py-0.5 text-[11px] font-semibold text-danger">
                Overdue
              </span>
            )}
            {/* Trophy Reward Pill */}
            {isCompleted && task.trophiesAwarded > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-bold text-gold">
                <Trophy className="h-3 w-3" /> +{task.trophiesAwarded}
              </span>
            ) : !isCompleted ? (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-gold/25 bg-gold/10 px-2 py-0.5 text-[11px] font-semibold text-gold"
                title="Trophies earned on completion (includes +10 on-time bonus if due date is not overdue)"
              >
                <Trophy className="h-3 w-3" /> +{potentialPoints}
              </span>
            ) : null}
          </div>

          {task.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">{task.description}</p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-subtle">
            {task.dueDate && (
              <span className={`inline-flex items-center gap-1 ${task.overdue ? 'font-medium text-danger' : ''}`}>
                <Calendar className="h-3.5 w-3.5" />
                {formatDisplayDate(task.dueDate)}
              </span>
            )}
            {task.dueTime && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatTime(task.dueTime)}
              </span>
            )}
            {task.recurrenceType !== 'NONE' && (
              <span className="inline-flex items-center gap-1 text-teal">
                <Repeat className="h-3.5 w-3.5" />
                {task.recurrenceInterval > 1
                  ? `Every ${task.recurrenceInterval} (${task.recurrenceType.toLowerCase()})`
                  : task.recurrenceType.charAt(0) + task.recurrenceType.slice(1).toLowerCase()}
              </span>
            )}
            {task.subtasks.length > 0 && (
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="inline-flex items-center gap-1 font-medium text-ink-muted hover:text-primary"
              >
                {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {doneSubtasks}/{task.subtasks.length} subtasks
              </button>
            )}
          </div>

          {/* Subtasks List */}
          {expanded && task.subtasks.length > 0 && (
            <div className="mt-3 space-y-1.5 rounded-xl border border-border bg-surface-muted/40 p-2.5">
              {task.subtasks.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onToggleSubtask(task.id, sub.id)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left text-xs transition-colors hover:bg-surface"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      sub.completed
                        ? 'border-success bg-success text-white'
                        : 'border-border-strong bg-surface-input'
                    }`}
                  >
                    {sub.completed && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </span>
                  <span className={sub.completed ? 'text-ink-subtle line-through' : 'text-ink'}>
                    {sub.title}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Row Actions */}
        <div className="flex shrink-0 items-center gap-1">
          {!isCompleted && task.status === 'PENDING' && (
            <button
              type="button"
              onClick={() => onStatusChange(task, 'IN_PROGRESS')}
              className="hidden rounded-lg px-2.5 py-1 text-xs font-medium text-teal transition-colors hover:bg-teal/10 sm:inline-flex"
              title="Move to In Progress"
            >
              Start
            </button>
          )}
          {isCompleted && (
            <button
              type="button"
              onClick={() => onStatusChange(task, 'PENDING')}
              className="rounded-lg p-1.5 text-ink-subtle transition-colors hover:bg-surface-muted hover:text-primary"
              title="Reopen task"
              aria-label="Reopen task"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(task)}
            className="rounded-lg p-1.5 text-ink-subtle transition-colors hover:bg-surface-muted hover:text-ink"
            title="Edit task"
            aria-label="Edit task"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            className="rounded-lg p-1.5 text-ink-subtle transition-colors hover:bg-danger/10 hover:text-danger"
            title="Delete task"
            aria-label="Delete task"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
