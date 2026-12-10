import { HandCoins, HeartHandshake, Landmark, Siren, BadgeDollarSign, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { FundType } from '@/types';
import { cn } from '@/lib/utils';

const FUND_CONFIG: Record<FundType, { icon: LucideIcon; className: string }> = {
  zakat: {
    icon: HandCoins,
    className: 'border-fund-zakat/30 bg-fund-zakat/10 text-fund-zakat',
  },
  sadaqah: {
    icon: HeartHandshake,
    className: 'border-fund-sadaqah/30 bg-fund-sadaqah/10 text-fund-sadaqah',
  },
  waqf: {
    icon: Landmark,
    className: 'border-fund-waqf/30 bg-fund-waqf/10 text-fund-waqf',
  },
  emergency: {
    icon: Siren,
    className: 'border-fund-emergency/30 bg-fund-emergency/10 text-fund-emergency',
  },
  membership: {
    icon: BadgeDollarSign,
    className: 'border-fund-membership/30 bg-fund-membership/10 text-fund-membership',
  },
};

interface FundTypeChipProps {
  fundType: FundType;
  className?: string;
}

export function FundTypeChip({ fundType, className }: FundTypeChipProps) {
  const { t } = useTranslation();
  const config = FUND_CONFIG[fundType];
  const Icon = config.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium',
        config.className,
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {t(`fundTypes.${fundType}`)}
    </span>
  );
}
