import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Ban, BellRing, CheckCircle2, Download, Search, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { eventsApi } from '@/api/events';
import { useEventDetail } from '@/hooks/use-phase3-queries';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { exportCsv, exportFileName } from '@/lib/export';
import { PageHeader } from '@/components/common/PageHeader';
import { DateText } from '@/components/common/DateText';
import { PhoneText } from '@/components/common/PhoneText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function EventDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { can } = usePermissions();
  const { data, isLoading, isError, refetch } = useEventDetail(id);
  const { checkIn, cancelEvent, registerEvent } = usePhase3Mutations();

  const [checkInSearch, setCheckInSearch] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [regOpen, setRegOpen] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');

  const filteredRegs = useMemo(() => {
    const list = data?.registrations ?? [];
    const q = checkInSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((r) => r.name.toLowerCase().includes(q) || r.phone.includes(q));
  }, [data?.registrations, checkInSearch]);

  if (isLoading) return <LoadingSkeleton variant="page" />;
  if (isError || !data) return <ErrorState onRetry={() => void refetch()} />;

  const { event } = data;
  const pct = event.capacity
    ? Math.min(100, Math.round((event.registeredCount / event.capacity) * 100))
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={event.titleAm}
        description={`${event.location}`}
        badge={<StatusBadge status={event.status} />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setRegOpen(true)}>
              <UserPlus className="h-4 w-4" />
              {t('events.registerAttendee')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                exportCsv(
                  exportFileName('attendees', 'csv'),
                  ['Name', 'Payment', 'CheckedIn'],
                  data.registrations.map((r) => [r.name, r.paymentStatus, r.checkedIn ? 'Yes' : 'No']),
                )
              }
            >
              <Download className="h-4 w-4" />
              {t('table.export')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={async () => {
                const res = await eventsApi.remind(event.id);
                toast.success(t('events.reminderSent', { count: res.sent }));
              }}
            >
              <BellRing className="h-4 w-4" />
              {t('events.sendReminder')}
            </Button>
            {can('event.create') && event.status !== 'cancelled' && (
              <Button type="button" size="sm" variant="destructive" onClick={() => setCancelOpen(true)}>
                <Ban className="h-4 w-4" />
                {t('events.cancelEvent')}
              </Button>
            )}
          </div>
        }
      />

      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <DateText value={event.startDateTime} withTime />
          <span className="tabular-nums font-medium">
            {event.registeredCount}
            {event.capacity ? ` / ${event.capacity}` : ''} ({pct}%)
          </span>
        </div>
        {event.capacity && <Progress value={pct} />}
      </Card>

      {/* Fast check-in search bar */}
      <Card className="space-y-4 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={checkInSearch}
            onChange={(e) => setCheckInSearch(e.target.value)}
            placeholder={t('events.checkInSearch')}
            className="h-12 pl-10 text-base"
          />
        </div>

        <ul className="divide-y">
          {filteredRegs.map((reg) => (
            <li key={reg.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-medium">{reg.name}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <PhoneText phone={reg.phone} personId={reg.id} />
                  <StatusBadge status={reg.paymentStatus} />
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant={reg.checkedIn ? 'secondary' : 'default'}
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

      <Dialog open={regOpen} onOpenChange={setRegOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('events.registerAttendee')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder={t('people.fields.fullName')}
            />
            <Input
              value={regPhone}
              onChange={(e) => setRegPhone(e.target.value)}
              placeholder="0911234567"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRegOpen(false)}>{t('common.cancel')}</Button>
            <Button
              onClick={async () => {
                if (!regName.trim() || !regPhone.trim()) return;
                await registerEvent.mutateAsync({
                  eventId: event.id,
                  input: { name: regName, phone: regPhone },
                });
                setRegName('');
                setRegPhone('');
                setRegOpen(false);
                toast.success(t('events.registeredToast'));
              }}
            >
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('events.cancelEvent')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t('events.cancelReasonPlaceholder')}
              rows={3}
            />
            <p className="rounded-md bg-muted p-2.5 text-xs text-muted-foreground">
              {t('events.cancelPreview', { count: event.registeredCount })}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>{t('common.cancel')}</Button>
            <Button
              variant="destructive"
              disabled={!cancelReason.trim()}
              onClick={async () => {
                await cancelEvent.mutateAsync({ id: event.id, reason: cancelReason });
                setCancelOpen(false);
                toast.success(t('events.cancelledToast'));
              }}
            >
              {t('common.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
