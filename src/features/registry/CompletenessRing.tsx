interface CompletenessRingProps {
  percent: number;
  size?: number;
}

export function CompletenessRing({ percent, size = 32 }: CompletenessRingProps) {
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;
  const colorClass =
    percent >= 80 ? 'text-success' : percent >= 50 ? 'text-warning' : 'text-destructive';

  return (
    <div
      className="inline-flex items-center gap-1.5"
      title={`${percent}%`}
      aria-label={`${percent}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={colorClass}
        />
      </svg>
      <span className="text-xs font-medium tabular-nums">{percent}%</span>
    </div>
  );
}
