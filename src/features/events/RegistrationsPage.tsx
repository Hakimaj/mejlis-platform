import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useRegistrations } from '@/hooks/use-phase3-queries';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { PageHeader } from '@/components/common/PageHeader';
import { PhoneText } from '@/components/common/PhoneText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export default function RegistrationsPage() {
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const { data, isLoading } = useRegistrations({ q: q || undefined });
  const { checkIn } = usePhase3Mutations();

  return (
    <div className="space-y-4">
      <PageHeader title={t('nav.items.registrations')} />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('table.searchPlaceholder')}
        className="max-w-sm"
      />
      {isLoading ? (
        <LoadingSkeleton variant="table" />
      ) : (
        <Card className="p-4">
          <ul className="divide-y">
            {(data?.items ?? []).map((reg) => (
              <li key={reg.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium">{reg.name}</p>
                  <Link to={`/events/${reg.eventId}`} className="text-xs text-primary hover:underline">
                    {reg.eventTitleAm}
                  </Link>
                  <div className="mt-1 flex items-center gap-2">
                    <PhoneText phone={reg.phone} personId={reg.id} className="text-xs" />
                    <StatusBadge status={reg.paymentStatus} />
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={reg.checkedIn ? 'secondary' : 'outline'}
                  onClick={() =>
                    void checkIn.mutateAsync({ regId: reg.id, checkedIn: !reg.checkedIn })
                  }
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {reg.checkedIn ? t('events.checkedIn') : t('events.markCheckIn')}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
