import { lazy, Suspense, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { InstitutionStatus } from '@/types';
import type { InstitutionListItem } from '@/types/api';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import type { AppMapMarker } from '@/shared/components/map/AppMap';

const AppMap = lazy(() => import('@/shared/components/map/AppMap'));

interface InstitutionMapViewProps {
  items: InstitutionListItem[];
  typeSlug: string;
  heightClassName?: string;
}

export function InstitutionMapView({
  items,
  typeSlug,
  heightClassName = 'h-[60vh] min-h-[320px]',
}: InstitutionMapViewProps) {
  const { t } = useTranslation();
  const markers = useMemo<AppMapMarker[]>(
    () => items
      .filter((item): item is InstitutionListItem & { lat: number; lng: number } =>
        typeof item.lat === 'number' && typeof item.lng === 'number')
      .map((item) => ({
        id: item.id,
        position: [item.lat, item.lng],
        label: item.nameAm,
        secondary: item.subCityNameAm ?? item.zoneNameAm,
        type: item.type,
        status: item.status satisfies InstitutionStatus,
        href: `/registry/${typeSlug}/${item.id}`,
        directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`,
      })),
    [items, typeSlug],
  );
  const fitKey = markers.map((marker) => `${marker.id}:${marker.position.join(',')}`).sort().join('|');

  if (markers.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed bg-card p-6 text-sm text-muted-foreground">
        {t('registry.map.noCoordinates')}
      </div>
    );
  }

  return (
    <Suspense fallback={<LoadingSkeleton variant="page" />}>
      <AppMap markers={markers} fitBounds fitKey={fitKey} clusterMarkers interactiveMode="cooperative" heightClassName={heightClassName} />
    </Suspense>
  );
}
