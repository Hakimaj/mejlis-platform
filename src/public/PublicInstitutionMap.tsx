import { lazy, Suspense, useMemo } from 'react';
import type { PublicInstitution } from '@/types/api';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import type { AppMapMarker } from '@/shared/components/map/AppMap';

const AppMap = lazy(() => import('@/shared/components/map/AppMap'));

export default function PublicInstitutionMap({
  items,
  userLocation,
  onMove,
  selectedMarkerId,
  onMarkerSelect,
}: {
  items: PublicInstitution[];
  userLocation?: { lat: number; lng: number };
  onMove?: (center: { lat: number; lng: number }) => void;
  selectedMarkerId?: string;
  onMarkerSelect?: (markerId: string) => void;
}) {
  const markers = useMemo<AppMapMarker[]>(
    () => items
      .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng))
      .map((item) => ({
        id: item.id,
        position: [item.lat, item.lng],
        label: item.nameEn ?? item.nameAm,
        secondary: item.zoneNameEn,
        type: item.type,
        photo: item.photos[0],
        distanceKm: 'distanceKm' in item && typeof item.distanceKm === 'number' ? item.distanceKm : undefined,
        href: `/directory/${item.type}/${item.id}`,
        directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`,
      })),
    [items],
  );

  return (
    <Suspense fallback={<LoadingSkeleton variant="page" />}>
      <AppMap
        markers={markers}
        userLocation={userLocation}
        selectedMarkerId={selectedMarkerId}
        onMarkerSelect={onMarkerSelect}
        onMapMoved={onMove}
        fitBounds={!userLocation}
        fitKey={markers.map((marker) => `${marker.id}:${marker.position.join(',')}`).sort().join('|')}
        interactiveMode="cooperative"
        heightClassName="h-[60vh] min-h-[320px] w-full"
      />
    </Suspense>
  );
}
