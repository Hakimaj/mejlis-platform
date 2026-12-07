import { cn } from '@/lib/utils';

interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span
      className={cn(
        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm',
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none">
        <path
          d="M20 4.5 24.5 15.5 35.5 20 24.5 24.5 20 35.5 15.5 24.5 4.5 20 15.5 15.5Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="#C9A24B"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="20" r="4.2" fill="#C9A24B" fillOpacity="0.85" />
      </svg>
    </span>
  );
}
