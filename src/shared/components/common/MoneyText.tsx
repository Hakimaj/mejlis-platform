import { cn } from '@/lib/utils';
import { formatMoney, formatMoneyCompact } from '@/lib/money';

interface MoneyTextProps {
  amount: number;
  compact?: boolean;
  className?: string;
}

export function MoneyText({ amount, compact = false, className }: MoneyTextProps) {
  return (
    <span dir="ltr" className={cn('tabular-nums', className)}>
      {compact ? formatMoneyCompact(amount) : formatMoney(amount)}
    </span>
  );
}
