import { ArrowUpRight, HandCoins } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { DashboardFundBreakdown } from '@/types/api';
import type { FundType } from '@/types';
import { Card } from '@/components/ui/card';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { MoneyText } from '@/components/common/MoneyText';
import { adminPath } from '@/lib/admin-path';

const FUND_ORDER: FundType[] = ['zakat', 'sadaqah', 'waqf', 'emergency'];

interface FundsCardProps {
  funds: DashboardFundBreakdown;
}

export function FundsCard({ funds }: FundsCardProps) {
  const { t } = useTranslation();

  return (
    <Link
      to={adminPath('/fundraising/donations')}
      className="group block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <Card className="flex h-full flex-col p-5 transition-all duration-200 hover:border-primary/30 hover:shadow-soft">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {t('dashboard.stats.fundsThisMonth')}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{t('dashboard.hints.fundSplit')}</p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/10 bg-primary/5 text-primary">
            <HandCoins className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <ul className="mt-3 flex-1 space-y-1.5">
          {FUND_ORDER.map((fund) => (
            <li
              key={fund}
              className="flex items-center justify-between gap-2 border-b border-dashed py-1 last:border-b-0"
            >
              <FundTypeChip fundType={fund} />
              <MoneyText amount={funds[fund]} className="text-sm font-semibold" />
            </li>
          ))}
        </ul>

        <p className="mt-2 flex items-center justify-between gap-2 text-[11px] leading-relaxed text-muted-foreground">
          {t('dashboard.charts.fundNote')}
          <ArrowUpRight
            className="h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden="true"
          />
        </p>
      </Card>
    </Link>
  );
}
