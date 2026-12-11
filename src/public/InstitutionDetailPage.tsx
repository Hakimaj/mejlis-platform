import { lazy, Suspense, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Copy, Navigation, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { publicApi } from './api';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { useUiStore } from '@/stores/ui';
import { formatKebele } from '@/lib/localize';
import { SmartImageGallery } from '@/components/common/SmartImageGallery';
import type { AppMapMarker } from '@/shared/components/map/AppMap';

const AppMap = lazy(() => import('@/shared/components/map/AppMap'));

export default function InstitutionDetailPage() {
  const { id = '', type = 'masjids' } = useParams();
  const { t } = useTranslation();
  const language = useUiStore((state) => state.language);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState<'wrong_info' | 'closed' | 'new_place' | 'other'>('wrong_info');
  const [message, setMessage] = useState('');
  const [phone, setPhone] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const detail = useQuery({ queryKey: ['public-institution', id], queryFn: () => publicApi.institution(id), enabled: Boolean(id) });
  const nearby = useQuery({
    queryKey: ['public-institution-nearby', id, detail.data?.lat, detail.data?.lng],
    queryFn: () => publicApi.nearby({ lat: detail.data!.lat, lng: detail.data!.lng, radiusKm: 25, type: detail.data!.type, limit: 5 }),
    enabled: Boolean(detail.data),
  });
  const report = useMutation({ mutationFn: () => publicApi.report({ institutionId: id, type: reportType, message, contactPhone: phone, website: honeypot }), onSuccess: () => { toast.success(t('directory.reportSent')); setReportOpen(false); setMessage(''); } });
  const item = detail.data;

  if (detail.isLoading) return <LoadingSkeleton variant="page" />;
  if (detail.isError || !item) return <ErrorState title={t('directory.notFound')} onRetry={() => void detail.refetch()} />;
  const name = language === 'en' ? item.nameEn ?? item.nameAm : item.nameAm;
  const typeDirectory: Record<string, string> = { masjid: 'masjids', madrasa: 'madrasas', school: 'schools', charity: 'charities' };
  const formatClock = (value?: string) => {
    if (!value) return '';
    const [hourText, minuteText] = value.split(':');
    const hour = Number(hourText);
    return `${hour % 12 || 12}:${minuteText} ${hour >= 12 ? 'PM' : 'AM'}`;
  };
  const destination = `https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`;
  const copyCoordinates = async () => {
    await navigator.clipboard.writeText(`${item.lat}, ${item.lng}`);
    toast.success(t('directory.copied'));
  };
  const share = async () => {
    if (navigator.share) await navigator.share({ title: name, url: window.location.href });
    else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t('directory.copied'));
    }
  };

  return (
    <article className="mx-auto max-w-4xl space-y-6">
      <Link to={`/directory/${typeDirectory[item.type] ?? type}`} className="inline-flex min-h-11 items-center gap-2 text-sm text-primary"><ArrowLeft className="h-4 w-4" />{t('directory.back')}</Link>
      <SmartImageGallery
        images={item.photos ?? []}
        kind={item.type === 'masjid' ? 'mosque' : item.type === 'madrasa' ? 'madrasa' : item.type === 'school' ? 'school' : 'charity'}
        className="h-64 w-full rounded-xl sm:h-96"
        aspectRatio="16 / 9"
      />
      <header><h1 className="text-3xl font-bold">{name}</h1><p className="mt-2 text-muted-foreground">{language === 'en' ? item.subCityNameEn : item.subCityNameAm} · {formatKebele(item.kebele, language)} · {language === 'en' ? item.zoneNameEn : item.zoneNameAm}</p></header>
      <p className="text-base leading-7">{language === 'en' ? item.publicDescriptionEn ?? item.publicDescriptionAm : item.publicDescriptionAm}</p>
      {language === 'en' && !item.publicDescriptionEn && item.publicDescriptionAm && <p className="text-xs text-muted-foreground">{t('directory.amharicOnly')}</p>}
      {(item.amenities?.length ?? 0) > 0 && <section><h2 className="font-semibold">{t('directory.amenities')}</h2><div className="mt-2 flex flex-wrap gap-2">{item.amenities?.map((amenity) => <span key={amenity} className="rounded-full border px-3 py-1.5 text-sm">{t(`directory.amenity.${amenity}`)}</span>)}</div></section>}
      {item.jumuahTime && <section className="rounded-xl border p-4"><h2 className="font-semibold">{t('directory.prayerInfo')}</h2><p className="mt-1 text-sm">{t('directory.jumuah')}: {formatClock(item.jumuahTime)}{language === 'am' ? ` / ${formatClock(item.jumuahTime).replace('PM','ከሰዓት').replace('AM','ጠዋት')}` : ''}</p>{item.eidPrayerNote && <p className="mt-1 text-sm">{item.eidPrayerNote}</p>}</section>}
      {item.imamName && <p className="text-sm"><strong>{t('directory.imam')}:</strong> {item.imamName}</p>}
      {item.publicPhone && <a href={`tel:${item.publicPhone}`} className="inline-flex min-h-11 items-center rounded-md border px-4 text-primary">{t('directory.call')}: {item.publicPhone}</a>}
      <div className="flex flex-wrap gap-2">
        <a href={destination} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm text-primary-foreground"><Navigation className="h-4 w-4" />{t('directory.directions')}</a>
        <button type="button" onClick={() => void copyCoordinates()} className="inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm"><Copy className="h-4 w-4" />{t('directory.copyCoordinates')}</button>
        <button type="button" onClick={() => void share()} className="inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm"><Share2 className="h-4 w-4" />{t('common.share')}</button>
        <button type="button" onClick={() => setReportOpen((value) => !value)} className="min-h-11 rounded-md border px-4 text-sm">{t('directory.reportCorrection')}</button>
      </div>
      <section aria-label={t('map.ariaLabel')}>
        <Suspense fallback={<LoadingSkeleton variant="page" />}>
          <AppMap
            markers={[{
              id: item.id,
              position: [item.lat, item.lng],
              label: name,
              type: item.type,
              photo: item.photos[0],
              directionsUrl: destination,
            } satisfies AppMapMarker]}
            center={[item.lat, item.lng]}
            zoom={13}
            interactiveMode="static"
            heightClassName="h-64 min-h-[320px]"
          />
        </Suspense>
      </section>
      {reportOpen && <form onSubmit={(event) => { event.preventDefault(); void report.mutateAsync(); }} className="space-y-3 rounded-xl border p-4">
        <h2 className="font-semibold">{t('directory.reportCorrection')}</h2>
        <select value={reportType} onChange={(event) => setReportType(event.target.value as typeof reportType)} className="h-11 w-full rounded-md border bg-background px-3"><option value="wrong_info">{t('directory.report.wrongInfo')}</option><option value="closed">{t('directory.report.closed')}</option><option value="new_place">{t('directory.report.newPlace')}</option><option value="other">{t('directory.report.other')}</option></select>
        <textarea required value={message} onChange={(event) => setMessage(event.target.value)} placeholder={t('directory.reportMessage')} className="min-h-28 w-full rounded-md border bg-background p-3" />
        <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t('directory.reportPhone')} className="h-11 w-full rounded-md border bg-background px-3" />
        <input value={honeypot} onChange={(event) => setHoneypot(event.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <button type="submit" disabled={report.isPending} className="min-h-11 rounded-md bg-primary px-4 text-sm text-primary-foreground">{t('common.submit')}</button>
      </form>}
      {nearby.data?.items.length ? <section><h2 className="text-xl font-semibold">{t('directory.nearby')}</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{nearby.data.items.filter((place) => place.id !== id).slice(0, 4).map((place) => <Link key={place.id} to={`/directory/${place.type}/${place.id}`} className="rounded-lg border p-3"><p className="font-medium">{language === 'en' ? place.nameEn ?? place.nameAm : place.nameAm}</p><p className="text-xs text-muted-foreground">{place.distanceKm.toFixed(1)} km</p></Link>)}</div></section> : null}
    </article>
  );
}
