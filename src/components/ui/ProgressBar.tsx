interface ProgressBarProps {
  value: number; // 0 to 100
  className?: string;
  barClassName?: string;
}

export function ProgressBar({ value, className = '', barClassName = '' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-slate-800/90 ${className}`.trim()}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {clamped > 0 && (
        <div
          className={`h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-blue-500 transition-all duration-500 ease-out ${barClassName}`.trim()}
          style={{ width: `${clamped}%` }}
        />
      )}
    </div>
  );
}
