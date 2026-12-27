import type { TaskPriority, TaskStatus } from '../../types';

const PRIORITY_STYLES: Record<TaskPriority, { label: string; className: string }> = {
  LOW: {
    label: 'Low',
    className: 'bg-surface-muted text-ink-muted border-border',
  },
  MEDIUM: {
    label: 'Medium',
    className: 'bg-info/10 text-info border-info/25',
  },
  HIGH: {
    label: 'High',
    className: 'bg-warning/15 text-warning border-warning/30',
  },
  URGENT: {
    label: 'Urgent',
    className: 'bg-danger/12 text-danger border-danger/25',
  },
};

const STATUS_STYLES: Record<TaskStatus, { label: string; className: string }> = {
  PENDING: {
    label: 'Pending',
    className: 'bg-surface-muted text-ink-muted border-border',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    className: 'bg-info/10 text-info border-info/25',
  },
  COMPLETED: {
    label: 'Completed',
    className: 'bg-primary-soft text-primary border-primary/25',
  },
};

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const style = PRIORITY_STYLES[priority];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style.className}`}
    >
      {style.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style.className}`}
    >
      {style.label}
    </span>
  );
}

export function CategoryBadge({ name, color }: { name: string; color?: string }) {
  const dotColor = color || '#6F8F63';
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-ink">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: dotColor }} />
      {name}
    </span>
  );
}
