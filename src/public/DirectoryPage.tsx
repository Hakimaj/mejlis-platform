import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Map as MapIcon, Search, LocateFixed } from 'lucide-react';
import { publicApi } from './api';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { SmartImage } from '@/components/common/SmartImage';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { useUiStore } from '@/stores/ui';
import type { PublicAmenity } from '@/types';

const PublicInstitutionMap = lazy(() => import('./PublicInstitutionMap'));
const typeKeys = ['masjids', 'madrasas', 'schools', 'charities'] as const;
const typeFromSlug: Record<string, string> = { masjids: 'masjid', madrasas: 'madrasa', schools: 'school', charities: 'charity' };

export default function DirectoryPage() {
  const { t, i18n } = useTranslation();
  const { type: routeType } = useParams();
  const [params, setParams] = useSearchParams();
  const type = typeFromSlug[routeType ?? 'masjids'] ?? 'masjid';
  const language = useUiStore((state) => state.language);
  const [mapMode, setMapMode] = useState(params.get('view') === 'map');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(() => {
    const lat = Number(params.get('lat'));
    const lng = Number(params.get('lng'));
    return Number.isFinite(lat) && Number.isFinite(lng) && lat && lng ? { lat, lng } : null;
  });
  const [geoState, setGeoState] = useState<'idle' | 'asking' | 'granted' | 'denied' | 'unavailable' | 'timeout'>('idle');
  const [searchAreaMoved, setSearchAreaMoved] = useState(false);
  const [searchAreaCenter, setSearchAreaCenter] = useState<{ lat: number; lng: number }>();
  const [searchAreaPending, setSearchAreaPending] = useState(false);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string>();
  const searchAreaTimer = useRef<number>();
  const searchAreaActionTimer = useRef<number>();
  const radius = Number(params.get('radius') ?? 5);
  const q = params.get('q') ?? '';
  const amenities = params.getAll('amenity') as PublicAmenity[];
  const nearby = params.get('near') === '1';
  const query = useQuery({
    queryKey: ['public-institutions', type, q, params.toString(), location?.lat, location?.lng],
    queryFn: () => nearby && location
      ? publicApi.nearby({ lat: location.lat, lng: location.lng, radiusKm: radius, type, amenities, limit: 50 }).then((result) => ({ items: result.items, total: result.items.length, page: 1, pageSize: 50 }))
      : publicApi.institutions({
          type,
          q,
          amenities,
          zoneId: params.get('zone') ?? undefined,
          subCityId: params.get('subCity') ?? undefined,
          lat: location?.lat,
          lng: location?.lng,
          sort: location ? 'nearest' : 'name',
          page: 1,
          pageSize: 50,
        }),
  });

  useEffect(() => {
    void i18n.changeLanguage(language);
  }, [language, i18n]);

  useEffect(() => {
    if (mapMode || !selectedMarkerId) return;
    document.getElementById(`institution-card-${selectedMarkerId}`)?.scrollIntoView({
      block: 'center',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }, [mapMode, selectedMarkerId]);

  useEffect(() => () => {
    window.clearTimeout(searchAreaTimer.current);
    window.clearTimeout(searchAreaActionTimer.current);
  }, []);

  const handleMapMoved = useCallback((center: { lat: number; lng: number }) => {
    setSearchAreaCenter(center);
    window.clearTimeout(searchAreaTimer.current);
    searchAreaTimer.current = window.setTimeout(() => setSearchAreaMoved(true), 400);
  }, []);

  const searchThisArea = () => {
    window.clearTimeout(searchAreaActionTimer.current);
    setSearchAreaPending(true);
    searchAreaActionTimer.current = window.setTimeout(() => {
      if (searchAreaCenter) setLocation(searchAreaCenter);
      setSearchAreaMoved(false);
      setSearchAreaPending(false);
    }, 400);
  };

  const updateParam = (key: string, value?: string) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  };
  const requestLocation = () => {
    if (!navigator.geolocation) { setGeoState('unavailable'); return; }
    setGeoState('asking');
    const timeout = window.setTimeout(() => setGeoState((state) => state === 'asking' ? 'timeout' : state), 12_000);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        window.clearTimeout(timeout);
        setGeoState('granted');
        const next = { lat: position.coords.latitude, lng: position.coords.longitude };
        setLocation(next);
        updateParam('near', '1');
        setParams((current) => {
          const result = new URLSearchParams(current);
          result.set('lat', String(next.lat));
          result.set('lng', String(next.lng));
          result.set('near', '1');
          return result;
        });
      },
      (error) => {
        window.clearTimeout(timeout);
        setGeoState(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 300_000 },
    );
  };

  const items = query.data?.items ?? [];
  const count = query.data?.total ?? 0;
  const namedItems = useMemo(() => items.map((item) => ({
    ...item,
    displayName: language === 'en' ? item.nameEn ?? item.nameAm : item.nameAm,
  })), [items, language]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-primary">{t('directory.kicker')}</p>
          <h1 className="text-2xl font-bold">{t(`directory.types.${type}`)}</h1>
        </div>
        <button type="button" onClick={requestLocation} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground">
          <LocateFixed className="h-4 w-4" />{t('directory.nearMe')}
        </button>
      </header>

      {nearby && <div className="rounded-xl border p-4 text-sm">
        <p className="font-medium">{t('directory.locationNotice')}</p>
        {geoState !== 'idle' && <p className="mt-1 text-muted-foreground">{t(`directory.geo.${geoState}`)}</p>}
        <div className="mt-3 flex flex-wrap gap-2">{[1, 2, 5, 10, 25].map((value) => (
          <button key={value} type="button" onClick={() => updateParam('radius', String(value))} className={`min-h-11 rounded-full border px-3 ${radius === value ? 'border-primary bg-primary/10 text-primary' : ''}`}>{value} km</button>
        ))}</div>
      </div>}

      <div className="flex flex-col gap-3 md:flex-row">
        <label className="flex min-h-11 flex-1 items-center gap-2 rounded-md border px-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(event) => updateParam('q', event.target.value)} placeholder={t('directory.searchPlaceholder')} className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
        <div className="flex gap-2">
          <button type="button" onClick={() => setMapMode(false)} className={`min-h-11 rounded-md border px-3 ${!mapMode ? 'bg-primary text-primary-foreground' : ''}`}>{t('directory.list')}</button>
          <button type="button" onClick={() => setMapMode(true)} className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3 ${mapMode ? 'bg-primary text-primary-foreground' : ''}`}><MapIcon className="h-4 w-4" />{t('directory.map')}</button>
        </div>
      </div>

      <nav className="flex gap-2 overflow-x-auto" aria-label={t('directory.typeTabs')}>
        {typeKeys.map((slug) => <Link key={slug} to={`/directory/${slug}${params.toString() ? `?${params.toString()}` : ''}`} className={`min-h-11 whitespace-nowrap rounded-full border px-4 py-2 text-sm ${slug === routeType || (!routeType && slug === 'masjids') ? 'border-primary bg-primary/10 font-semibold text-primary' : ''}`}>{t(`directory.types.${typeFromSlug[slug]}`)}</Link>)}
      </nav>

      {query.isLoading ? <LoadingSkeleton variant="cards" /> : query.isError ? <ErrorState onRetry={() => void query.refetch()} /> :
        count === 0 ? <EmptyState title={t('directory.empty')} /> : mapMode ? (
          <div className="relative">
            {searchAreaMoved && <button type="button" disabled={searchAreaPending} onClick={searchThisArea} className="absolute left-1/2 top-3 z-[500] min-h-11 -translate-x-1/2 rounded-md bg-card px-4 text-sm shadow disabled:opacity-60">{t('directory.searchArea')}</button>}
            <Suspense fallback={<LoadingSkeleton variant="page" />}>
              <PublicInstitutionMap
                items={namedItems}
                userLocation={location ?? undefined}
                selectedMarkerId={selectedMarkerId}
                onMarkerSelect={(id) => { setSelectedMarkerId(id); setMapMode(false); }}
                onMove={handleMapMoved}
              />
            </Suspense>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {namedItems.map((item) => (
              <Link id={`institution-card-${item.id}`} key={item.id} to={`/directory/${item.type}/${item.id}`} onMouseEnter={() => setSelectedMarkerId(item.id)} onFocus={() => setSelectedMarkerId(item.id)} className={`overflow-hidden rounded-xl border bg-card hover:border-primary ${selectedMarkerId === item.id ? 'border-primary ring-2 ring-primary/30' : ''}`}>
                <SmartImage
                  src={item.photos[0]}
                  kind={item.type === 'masjid' ? 'mosque' : item.type === 'madrasa' ? 'madrasa' : item.type === 'school' ? 'school' : 'charity'}
                  className="h-44 w-full"
                  aspectRatio="16 / 9"
                />
                <div className="p-4">
                  <h2 className="font-semibold">{item.displayName}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{language === 'en' ? item.subCityNameEn : item.subCityNameAm} · {language === 'en' ? item.zoneNameEn : item.zoneNameAm}</p>
                  {item.jumuahTime && <p className="mt-2 text-sm">{t('directory.jumuah')}: {item.jumuahTime}</p>}
                  {'distanceKm' in item && <p className="mt-1 text-xs font-semibold text-primary">{(item as { distanceKm: number }).distanceKm.toFixed(1)} km</p>}
                </div>
              </Link>
            ))}
          </div>
        )}
    </div>
  );
}
