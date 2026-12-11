import { lazy, Suspense } from 'react';
import { LocateFixed } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';

const AppMap = lazy(() => import('@/shared/components/map/AppMap'));

interface MapPickerProps {
  lat?: number;
  lng?: number;
  onChange: (coords: { lat: number; lng: number }) => void;
}

export function MapPicker({ lat, lng, onChange }: MapPickerProps) {
  const { t } = useTranslation();
  const hasCoords = typeof lat === 'number' && typeof lng === 'number';
  const position: [number, number] | undefined = hasCoords ? [lat, lng] : undefined;

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error(t('registry.map.geoUnsupported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => onChange({
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
      }),
      () => toast.error(t('registry.map.geoFailed')),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{t('registry.map.pickerHint')}</p>
        <Button type="button" variant="outline" size="sm" onClick={useCurrentLocation}>
          <LocateFixed className="h-3.5 w-3.5" />{t('registry.map.useCurrentLocation')}
        </Button>
      </div>
      <div className="h-64 min-h-[320px] overflow-hidden rounded-lg border">
        <Suspense fallback={<LoadingSkeleton variant="page" />}>
          <AppMap
            interactiveMode="cooperative"
            heightClassName="h-full min-h-[320px]"
            center={position}
            draggablePin={{ position, onChange: ([nextLat, nextLng]) => onChange({ lat: nextLat, lng: nextLng }) }}
          />
        </Suspense>
      </div>
    </div>
  );
}
