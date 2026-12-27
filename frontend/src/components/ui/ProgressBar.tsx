interface ProgressBarProps {
  value: number;
  className?: string;
  heightClass?: string;
}

export function ProgressBar({ value, className = '', heightClass = 'h-2.5' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-surface-muted ${heightClass} ${className}`}>
      <div
        className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
