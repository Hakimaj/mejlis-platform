import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import type { PublicInstitution } from '@/types/api';

const icons = new Map<string, L.DivIcon>();
function markerIcon(type: string) {
  if (!icons.has(type)) {
    icons.set(type, L.divIcon({
      className: 'public-place-marker',
      html: `<span>${type === 'masjid' ? 'م' : type === 'school' ? 'س' : type === 'charity' ? 'خ' : 'د'}</span>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
    }));
  }
  return icons.get(type);
}

function MoveTracker({ onMove }: { onMove?: () => void }) {
  useMapEvents({ moveend: () => onMove?.() });
  return null;
}

export default function PublicInstitutionMap({
  items,
  userLocation,
  onMove,
}: {
  items: PublicInstitution[];
  userLocation?: { lat: number; lng: number };
  onMove?: () => void;
}) {
  const center: [number, number] = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [11.594, 37.390];
  return (
    <MapContainer center={center} zoom={12} className="h-[480px] w-full rounded-xl">
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MoveTracker onMove={onMove} />
      {userLocation && <Marker position={[userLocation.lat, userLocation.lng]} icon={markerIcon('user')} />}
      {items.filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng)).map((item) => (
        <Marker key={item.id} position={[item.lat, item.lng]} icon={markerIcon(item.type)}>
          <Popup>
            <strong>{item.nameEn ?? item.nameAm}</strong>
            <div className="mt-2">
              <a href={`/directory/${item.type}/${item.id}`} className="text-primary underline">Open</a>
              {' · '}
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}`} target="_blank" rel="noreferrer" className="text-primary underline">Directions</a>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
