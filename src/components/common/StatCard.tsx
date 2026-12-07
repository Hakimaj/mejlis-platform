import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: LucideIcon;
  href?: string;
  tone?: 'default' | 'warning' | 'gold';
  className?: string;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = 'default',
  className,
}: StatCardProps) {
  const content = (
    <Card
      className={cn(
        'group relative h-full overflow-hidden p-5 transition-all duration-200',
        href && 'hover:border-primary/30 hover:shadow-soft',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <div className="text-2xl font-semibold tracking-tight text-foreground">{value}</div>
        </div>
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border',
            tone === 'warning'
              ? 'border-warning/20 bg-warning/10 text-warning'
              : tone === 'gold'
                ? 'border-accent-foreground/10 bg-accent text-accent-foreground'
                : 'border-primary/10 bg-primary/5 text-primary',
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        {hint && <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>}
        {href && (
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden="true"
          />
        )}
      </div>
    </Card>
  );

  if (!href) return content;

  return (
    <Link
      to={href}
      className="block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {content}
    </Link>
  );
}
