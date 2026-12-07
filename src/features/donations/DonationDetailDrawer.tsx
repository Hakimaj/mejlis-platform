import { useState } from 'react';
import { CheckCircle2, Printer, RefreshCw, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { DonationListItem } from '@/types/api';
import { donationsApi } from '@/api/donations';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { amountToAmharicWords } from '@/lib/money';
import { formatDate } from '@/lib/calendar';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { MoneyText } from '@/components/common/MoneyText';
import { DateText } from '@/components/common/DateText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

interface DonationDetailDrawerProps {
  donation: DonationListItem | null;
  onOpenChange: (open: boolean) => void;
}

export function DonationDetailDrawer({ donation, onOpenChange }: DonationDetailDrawerProps) {
  const { t, i18n } = useTranslation();
  const { reverifyDonation } = usePhase3Mutations();
  const [resending, setResending] = useState(false);
  const locale = i18n.language === 'en' ? 'en' : 'am';

  if (!donation) return null;

  const timeline = donation.timeline ?? [
    { step: 'created', at: donation.createdAt },
    { step: 'gateway_redirected', at: donation.createdAt },
    { step: 'webhook_received', at: donation.createdAt },
    ...(donation.status === 'success' ? [{ step: 'verified', at: donation.createdAt }] : []),
  ];

  return (
    <Sheet open={Boolean(donation)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{t('donations.detailTitle')}</SheetTitle>
          <SheetDescription>{donation.txRef}</SheetDescription>
        </SheetHeader>

        <div className="mt-5 space-y-5">
          <div className="rounded-lg border p-4 space-y-2">
            <div className="flex items-center justify-between">
              <FundTypeChip fundType={donation.fundType} />
              <StatusBadge status={donation.status} />
            </div>
            <MoneyText amount={donation.amount} className="block text-2xl font-bold" />
            <p className="text-xs text-muted-foreground">{amountToAmharicWords(donation.amount)}</p>
            <p className="text-sm">{donation.campaignTitleAm}</p>
            <p className="text-xs text-muted-foreground">
              {donation.isAnonymous
                ? t('dashboard.recentDonations.anonymous')
                : donation.donorName ?? '—'}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t('donations.timelineTitle')}
            </h4>
            <ul className="space-y-2 text-xs">
              {timeline.map((item, idx) => (
                <li key={idx} className="flex items-center justify-between rounded-md border px-3 py-2">
                  <span className="flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    {t(`donations.timeline.${item.step}`, { defaultValue: item.step })}
                  </span>
                  <DateText value={item.at} withTime className="text-muted-foreground" />
                </li>
              ))}
            </ul>
          </div>

          {/* Printable receipt section */}
          <div className="rounded-lg border border-dashed bg-muted/20 p-4 text-xs space-y-1.5">
            <p className="font-bold">{t('app.name')}</p>
            <p>{t('donations.receiptTitle')} #{donation.receiptNumber ?? donation.txRef}</p>
            <p>
              {t('donations.amountWords')}: <strong>{amountToAmharicWords(donation.amount)}</strong>
            </p>
            <p>
              {t('calendar.ethiopian')}: {formatDate(donation.createdAt, 'ethiopian', locale)}
            </p>
            <p>
              {t('calendar.gregorian')}: {formatDate(donation.createdAt, 'gregorian', locale)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            {(donation.status === 'pending' || donation.status === 'failed') && (
              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  await reverifyDonation.mutateAsync(donation.id);
                  toast.success(t('donations.reverifiedToast'));
                }}
              >
                <RefreshCw className="h-4 w-4" />
                {t('donations.reverify')}
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              {t('registry.detail.print')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={resending}
              onClick={async () => {
                setResending(true);
                await donationsApi.resendReceipt(donation.id);
                setResending(false);
                toast.success(t('donations.receiptSent'));
              }}
            >
              <Send className="h-4 w-4" />
              {t('donations.resendReceipt')}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
