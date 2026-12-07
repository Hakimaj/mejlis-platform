import { useState } from 'react';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import { LocateFixed } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DEFAULT_MAP_CENTER, PIN_ICON } from './leaflet-setup';

interface MapPickerProps {
  lat?: number;
  lng?: number;
  onChange: (coords: { lat: number; lng: number }) => void;
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (event) => {
      onPick(Number(event.latlng.lat.toFixed(6)), Number(event.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

export function MapPicker({ lat, lng, onChange }: MapPickerProps) {
  const { t } = useTranslation();
  const [locating, setLocating] = useState(false);
  const hasCoords = typeof lat === 'number' && typeof lng === 'number';
  const position: [number, number] = hasCoords ? [lat, lng] : DEFAULT_MAP_CENTER;

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error(t('registry.map.geoUnsupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      () => {
        toast.error(t('registry.map.geoFailed'));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{t('registry.map.pickerHint')}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={useCurrentLocation}
          disabled={locating}
        >
          <LocateFixed className="h-3.5 w-3.5" />
          {locating ? t('common.loading') : t('registry.map.useCurrentLocation')}
        </Button>
      </div>
      <div className="h-64 overflow-hidden rounded-lg border">
        <MapContainer center={position} zoom={13} className="h-full w-full z-0">
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={(nextLat, nextLng) => onChange({ lat: nextLat, lng: nextLng })} />
          {hasCoords && (
            <Marker
              position={position}
              icon={PIN_ICON}
              draggable
              eventHandlers={{
                dragend: (event) => {
                  const marker = event.target;
                  const next = marker.getLatLng();
                  onChange({
                    lat: Number(next.lat.toFixed(6)),
                    lng: Number(next.lng.toFixed(6)),
                  });
                },
              }}
            />
          )}
        </MapContainer>
      </div>
    </div>
  );
}
