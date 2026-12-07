import { BadgeCheck, Circle, KeyRound, Landmark, Map, MapPinOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { LandStatus } from '@/types';
import { Badge } from '@/components/ui/badge';

const CONFIG: Record<
  LandStatus,
  { icon: typeof Map; variant: 'success' | 'warning' | 'gold' | 'info' | 'muted' | 'outline' }
> = {
  has_map: { icon: Map, variant: 'success' },
  no_map: { icon: MapPinOff, variant: 'warning' },
  waqf: { icon: Landmark, variant: 'gold' },
  purchased: { icon: BadgeCheck, variant: 'info' },
  rented: { icon: KeyRound, variant: 'muted' },
  other: { icon: Circle, variant: 'outline' },
};

export function LandStatusBadge({ status }: { status: LandStatus }) {
  const { t } = useTranslation();
  const config = CONFIG[status] ?? CONFIG.other;
  const Icon = config.icon;
  return (
    <Badge variant={config.variant} className="gap-1.5 whitespace-nowrap">
      <Icon aria-hidden="true" />
      {t(`registry.landStatuses.${status}`)}
    </Badge>
  );
}
