import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { Event } from '@/types';
import { useCampaigns } from '@/hooks/use-phase3-queries';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { FileUploader } from '@/components/common/FileUploader';
import { fileAsDataUrl } from '@/shared/media/file';
import { MapPicker } from '@/components/common/map/MapPicker';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface EventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event?: Event;
}

const EVENT_TYPES = [
  'lecture',
  'eid_prayer',
  'fundraiser_dinner',
  'training',
  'hajj_umrah',
  'meeting',
  'other',
];

export function EventFormDialog({ open, onOpenChange, event }: EventFormDialogProps) {
  const { t } = useTranslation();
  const { data: campaigns } = useCampaigns({ pageSize: 100 });
  const { createEvent, updateEvent } = usePhase3Mutations();

  const [titleAm, setTitleAm] = useState(event?.titleAm ?? '');
  const [titleEn, setTitleEn] = useState(event?.titleEn ?? '');
  const [type, setType] = useState(event?.type ?? 'lecture');
  const [startDateTime, setStartDateTime] = useState(
    event?.startDateTime.slice(0, 16) ?? new Date().toISOString().slice(0, 16),
  );
  const [endDateTime, setEndDateTime] = useState(
    event?.endDateTime.slice(0, 16) ?? new Date().toISOString().slice(0, 16),
  );
  const [isRecurring, setIsRecurring] = useState(Boolean(event?.isRecurring));
  const [location, setLocation] = useState(event?.location ?? '');
  const [lat, setLat] = useState<number | undefined>(event?.lat);
  const [lng, setLng] = useState<number | undefined>(event?.lng);
  const [capacity, setCapacity] = useState(event?.capacity ? String(event.capacity) : '150');
  const [isPaid, setIsPaid] = useState(Boolean(event?.isPaid));
  const [price, setPrice] = useState(event?.price ? String(event.price) : '250');
  const [linkedCampaignId, setLinkedCampaignId] = useState(event?.linkedCampaignId ?? '');
  const [registrationDeadline, setRegistrationDeadline] = useState(
    event?.registrationDeadline?.slice(0, 10) ?? '',
  );
  const [coverImage, setCoverImage] = useState<string | undefined>(event?.coverImage);
  const [description, setDescription] = useState(event?.description ?? '');

  const submit = async () => {
    if (!titleAm.trim() || !location.trim()) return;
    const payload = {
      titleAm: titleAm.trim(),
      titleEn: titleEn.trim() || undefined,
      type,
      startDateTime: new Date(startDateTime).toISOString(),
      endDateTime: new Date(endDateTime).toISOString(),
      timezone: 'Africa/Addis_Ababa',
      isRecurring,
      location: location.trim(),
      lat,
      lng,
      capacity: capacity ? Number(capacity) : undefined,
      isPaid,
      price: isPaid && price ? Number(price) : undefined,
      linkedCampaignId: linkedCampaignId || undefined,
      registrationDeadline: registrationDeadline || undefined,
      coverImage,
      description: description.trim() || undefined,
    };
    if (event) {
      await updateEvent.mutateAsync({ id: event.id, input: payload });
      toast.success(t('events.updatedToast'));
    } else {
      await createEvent.mutateAsync(payload);
      toast.success(t('events.createdToast'));
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{event ? t('events.editTitle') : t('events.createTitle')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">{t('registry.form.nameAm')}</label>
              <Input value={titleAm} onChange={(e) => setTitleAm(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('registry.form.nameEn')}</label>
              <Input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('campaigns.fields.category')}</label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((et) => (
                    <SelectItem key={et} value={et}>{t(`events.types.${et}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('events.capacity')}</label>
              <Input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('events.startDateTime')} (EAT)</label>
              <Input type="datetime-local" value={startDateTime} onChange={(e) => setStartDateTime(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('events.endDateTime')} (EAT)</label>
              <Input type="datetime-local" value={endDateTime} onChange={(e) => setEndDateTime(e.target.value)} />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-xs">
            <label className="flex items-center gap-2">
              <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
              <span>{t('campaigns.form.allowRecurring')}</span>
            </label>
            <label className="flex items-center gap-2">
              <Switch checked={isPaid} onCheckedChange={setIsPaid} />
              <span>{t('events.paidEvent')}</span>
            </label>
          </div>

          {isPaid && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">{t('events.price')}</label>
                <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('events.linkedCampaign')}</label>
                <Select
                  value={linkedCampaignId || '__none__'}
                  onValueChange={(v) => setLinkedCampaignId(v === '__none__' ? '' : v)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">{t('common.none')}</SelectItem>
                    {(campaigns?.items ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.titleAm}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">{t('dashboard.events.location')}</label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('events.registrationDeadline')}</label>
              <Input type="date" value={registrationDeadline} onChange={(e) => setRegistrationDeadline(e.target.value)} />
            </div>
          </div>

          <MapPicker
            lat={lat}
            lng={lng}
            onChange={(c) => {
              setLat(c.lat);
              setLng(c.lng);
            }}
          />

          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('campaigns.fields.description')}
            rows={2}
          />

          <FileUploader
            accept=".jpg,.jpeg,.png"
            onChange={(f) => {
              if (!f) {
                setCoverImage(undefined);
                return;
              }
              void fileAsDataUrl(f)
                .then(setCoverImage)
                .catch((error: unknown) => {
                  console.error('Could not read event cover image.', error);
                  toast.error(t('upload.readFailed'));
                });
            }}
          />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            disabled={!titleAm.trim() || !location.trim()}
            onClick={() => void submit()}
          >
            {t('common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
