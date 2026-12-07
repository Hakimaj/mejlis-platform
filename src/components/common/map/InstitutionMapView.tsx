import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import { useTranslation } from 'react-i18next';
import type { InstitutionStatus } from '@/types';
import type { InstitutionListItem } from '@/types/api';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { clusterIcon, DEFAULT_MAP_CENTER } from './leaflet-setup';

const STATUS_COLOR: Record<InstitutionStatus, string> = {
  active: '#15803d',
  inactive: '#64748b',
  under_construction: '#d97706',
  disputed: '#dc2626',
  ordered_to_demolish: '#991b1b',
};

interface InstitutionMapViewProps {
  items: InstitutionListItem[];
  typeSlug: string;
  heightClassName?: string;
}

function ZoomWatcher({ onZoomChange }: { onZoomChange: (zoom: number) => void }) {
  useMapEvents({
    zoomend: (event) => onZoomChange(event.target.getZoom()),
  });
  return null;
}

export function InstitutionMapView({
  items,
  typeSlug,
  heightClassName = 'h-[480px]',
}: InstitutionMapViewProps) {
  const { t } = useTranslation();
  const [zoom, setZoom] = useState(12);

  const mappable = useMemo(
    () =>
      items.filter(
        (item): item is InstitutionListItem & { lat: number; lng: number } =>
          typeof item.lat === 'number' && typeof item.lng === 'number',
      ),
    [items],
  );

  const center = useMemo<[number, number]>(() => {
    if (mappable.length === 0) return DEFAULT_MAP_CENTER;
    const lat = mappable.reduce((sum, item) => sum + item.lat, 0) / mappable.length;
    const lng = mappable.reduce((sum, item) => sum + item.lng, 0) / mappable.length;
    return [lat, lng];
  }, [mappable]);

  // Grid clustering when zoomed out (< 14)
  const clusters = useMemo(() => {
    if (zoom >= 14) {
      return mappable.map((item) => ({ lat: item.lat, lng: item.lng, items: [item] }));
    }
    const cellSize = zoom <= 9 ? 0.15 : zoom <= 11 ? 0.04 : 0.012;
    const buckets = new Map<string, typeof mappable>();
    mappable.forEach((item) => {
      const gx = Math.floor(item.lat / cellSize);
      const gy = Math.floor(item.lng / cellSize);
      const key = `${gx}:${gy}`;
      const list = buckets.get(key) ?? [];
      list.push(item);
      buckets.set(key, list);
    });
    return Array.from(buckets.values()).map((bucket) => ({
      lat: bucket.reduce((s, i) => s + i.lat, 0) / bucket.length,
      lng: bucket.reduce((s, i) => s + i.lng, 0) / bucket.length,
      items: bucket,
    }));
  }, [mappable, zoom]);

  if (mappable.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed bg-card p-6 text-sm text-muted-foreground">
        {t('registry.map.noCoordinates')}
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-lg border bg-card ${heightClassName}`}>
      <MapContainer center={center} zoom={12} className="h-full w-full z-0">
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ZoomWatcher onZoomChange={setZoom} />
        {clusters.map((cluster, idx) =>
          cluster.items.length === 1 ? (
            <CircleMarker
              key={cluster.items[0].id}
              center={[cluster.lat, cluster.lng]}
              radius={8}
              pathOptions={{
                color: '#ffffff',
                weight: 2,
                fillColor: STATUS_COLOR[cluster.items[0].status] ?? '#0F5B4D',
                fillOpacity: 0.9,
              }}
            >
              <Popup>
                <div className="min-w-[180px] space-y-2 text-xs">
                  <div>
                    <p className="font-semibold text-foreground">{cluster.items[0].nameAm}</p>
                    <p className="text-muted-foreground">
                      {cluster.items[0].subCityNameAm ?? cluster.items[0].zoneNameAm}
                    </p>
                  </div>
                  <StatusBadge status={cluster.items[0].status} />
                  <div>
                    <Button asChild size="sm" className="h-7 w-full text-xs">
                      <Link to={`/registry/${typeSlug}/${cluster.items[0].id}`}>
                        {t('registry.actions.open')}
                      </Link>
                    </Button>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ) : (
            <Marker
              key={`cluster-${idx}`}
              position={[cluster.lat, cluster.lng]}
              icon={clusterIcon(cluster.items.length)}
            >
              <Popup>
                <div className="max-h-48 space-y-1.5 overflow-y-auto text-xs">
                  <p className="font-semibold">
                    {t('registry.map.clusterCount', { count: cluster.items.length })}
                  </p>
                  {cluster.items.slice(0, 6).map((item) => (
                    <Link
                      key={item.id}
                      to={`/registry/${typeSlug}/${item.id}`}
                      className="block truncate text-primary hover:underline"
                    >
                      {item.nameAm}
                    </Link>
                  ))}
                </div>
              </Popup>
            </Marker>
          ),
        )}
      </MapContainer>
    </div>
  );
}
