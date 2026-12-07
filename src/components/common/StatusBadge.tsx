import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Circle,
  Clock3,
  FileEdit,
  Gavel,
  Hammer,
  PauseCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface StatusConfig {
  variant: BadgeProps['variant'];
  icon: LucideIcon;
}

const STATUS_CONFIG: Record<string, StatusConfig> = {
  active: { variant: 'success', icon: CheckCircle2 },
  inactive: { variant: 'muted', icon: Circle },
  ordered_to_demolish: { variant: 'danger', icon: Gavel },
  under_construction: { variant: 'warning', icon: Hammer },
  disputed: { variant: 'danger', icon: AlertTriangle },
  draft: { variant: 'muted', icon: FileEdit },
  pending: { variant: 'warning', icon: Clock3 },
  approved: { variant: 'success', icon: CheckCircle2 },
  rejected: { variant: 'danger', icon: XCircle },
  pending_approval: { variant: 'warning', icon: Clock3 },
  paused: { variant: 'warning', icon: PauseCircle },
  completed: { variant: 'success', icon: CheckCircle2 },
  failed: { variant: 'danger', icon: XCircle },
  success: { variant: 'success', icon: CheckCircle2 },
  refunded: { variant: 'info', icon: RotateCcw },
  published: { variant: 'success', icon: CheckCircle2 },
  cancelled: { variant: 'muted', icon: Ban },
  paid: { variant: 'success', icon: CheckCircle2 },
  free: { variant: 'muted', icon: Circle },
  not_applicable: { variant: 'muted', icon: Circle },
  pending_review: { variant: 'warning', icon: Clock3 },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
  label?: string;
}

export function StatusBadge({ status, className, label }: StatusBadgeProps) {
  const { t } = useTranslation();
  const config = STATUS_CONFIG[status] ?? { variant: 'outline' as const, icon: Circle };
  const Icon = config.icon;
  const text = label ?? t(`status.${status}`, { defaultValue: status });

  return (
    <Badge variant={config.variant} className={cn('gap-1.5 whitespace-nowrap', className)}>
      <Icon aria-hidden="true" />
      <span>{text}</span>
    </Badge>
  );
}
