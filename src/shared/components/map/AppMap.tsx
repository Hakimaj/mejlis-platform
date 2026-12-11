import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed, Maximize, Minus, Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { SmartImage } from '@/components/common/SmartImage';
import { DEFAULT_MAP_CENTER, clusterIcon } from '@/components/common/map/leaflet-setup';
import { decideWheelAction, isGestureHintVisible, shouldFitBounds } from './useCooperativeGestures';

export type MapInteractiveMode = 'full' | 'cooperative' | 'static';

export interface AppMapMarker {
  id: string;
  position: [number, number];
  label: string;
  secondary?: string;
  type?: string;
  photo?: string;
  href?: string;
  directionsUrl?: string;
  distanceKm?: number;
  color?: string;
  status?: string;
}

interface AppMapProps {
  markers?: AppMapMarker[];
  selectedMarkerId?: string;
  interactiveMode?: MapInteractiveMode;
  heightClassName?: string;
  center?: [number, number];
  zoom?: number;
  fitBounds?: boolean;
  fitKey?: string;
  draggablePin?: { position?: [number, number]; onChange: (position: [number, number]) => void };
  onMarkerSelect?: (markerId: string) => void;
  onMapClick?: (position: [number, number]) => void;
  onMapMoved?: (center: { lat: number; lng: number }) => void;
  userLocation?: { lat: number; lng: number; accuracy?: number };
  clusterMarkers?: boolean;
}

const ETHIOPIA_BOUNDS: L.LatLngBoundsExpression = [[3.3, 32.9], [15, 48]];
const SELECTED_COLOR = '#b45309';
const TYPE_COLORS: Record<string, string> = {
  masjid: '#0f5b4d',
  madrasa: '#1d4ed8',
  school: '#7c3aed',
  charity: '#b45309',
  user: '#dc2626',
};

function markerIcon(marker: AppMapMarker, selected: boolean) {
  const color = selected ? SELECTED_COLOR : TYPE_COLORS[marker.type ?? ''] ?? '#0f5b4d';
  const letter = marker.type === 'masjid' ? 'م' : marker.type === 'school' ? 'س' : marker.type === 'charity' ? 'خ' : 'د';
  return L.divIcon({
    className: 'app-map-marker',
    html: `<span style="display:grid;place-items:center;width:34px;height:34px;border-radius:50%;border:3px solid white;background:${color};color:white;font-weight:700;box-shadow:0 2px 6px #0005">${letter}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function PinMarker({ position, onChange }: { position: [number, number]; onChange: (position: [number, number]) => void }) {
  return (
    <Marker
      position={position}
      icon={markerIcon({ id: 'pin', position, label: '' }, true)}
      draggable
      eventHandlers={{
        dragend: (event) => {
          const point = event.target.getLatLng();
          onChange([Number(point.lat.toFixed(6)), Number(point.lng.toFixed(6))]);
        },
      }}
    />
  );
}

function MapEvents({
  onMapClick,
  onMove,
}: {
  onMapClick?: (position: [number, number]) => void;
  onMove?: (center: { lat: number; lng: number }) => void;
}) {
  useMapEvents({
    click: (event) => onMapClick?.([Number(event.latlng.lat.toFixed(6)), Number(event.latlng.lng.toFixed(6))]),
    dragend: (event) => {
      const { lat, lng } = event.target.getCenter();
      onMove?.({ lat, lng });
    },
  });
  return null;
}

function CooperativeGestureController({
  active,
  onHint,
}: {
  active: boolean;
  onHint: (message: 'wheel' | 'touch') => void;
}) {
  const map = useMap();
  const hintAt = useRef(0);

  useEffect(() => {
    if (!active) return;
    const container = map.getContainer();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    map.dragging.enable();
    map.scrollWheelZoom.disable();
    let accumulatedDelta = 0;
    let lastPointer = L.point(0, 0);
    let wheelTimer = 0;

    const showHint = (message: 'wheel' | 'touch') => {
      const now = Date.now();
      if (isGestureHintVisible(hintAt.current, now)) return;
      hintAt.current = now;
      onHint(message);
    };

    const onWheel = (event: WheelEvent) => {
      const action = decideWheelAction(event);
      if (action === 'zoom') {
        event.preventDefault();
        accumulatedDelta += event.deltaY;
        lastPointer = map.mouseEventToContainerPoint(event);
        window.clearTimeout(wheelTimer);
        wheelTimer = window.setTimeout(() => {
          const delta = Math.sign(accumulatedDelta) * Math.max(0.5, Math.min(1.5, Math.abs(accumulatedDelta) / 240));
          map.setZoomAround(lastPointer, Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), map.getZoom() - delta)), {
            animate: !reducedMotion,
          });
          accumulatedDelta = 0;
        }, 35);
      } else if (action === 'hint') {
        showHint('wheel');
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      if (!active) return;
      if (event.touches.length === 1) {
        map.dragging.disable();
        showHint('touch');
      } else if (event.touches.length >= 2) {
        map.dragging.enable();
        map.touchZoom.enable();
      }
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) map.dragging.disable();
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      window.clearTimeout(wheelTimer);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
      map.dragging.enable();
    };
  }, [active, map, onHint]);

  return null;
}

function MapSizer() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false, debounceMoveend: true }));
    observer.observe(container);
    const visible = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) map.invalidateSize({ pan: false });
    });
    visible.observe(container);
    return () => {
      observer.disconnect();
      visible.disconnect();
    };
  }, [map]);
  return null;
}

function LocationUpdater({ location }: { location?: { lat: number; lng: number } }) {
  const map = useMap();
  const previous = useRef<string>();
  useEffect(() => {
    if (!location) return;
    const key = `${location.lat}:${location.lng}`;
    if (previous.current === key) return;
    previous.current = key;
    map.setView([location.lat, location.lng], map.getZoom(), { animate: false });
  }, [location, map]);
  return null;
}

function BoundsFitter({ markers, fitKey, enabled }: { markers: AppMapMarker[]; fitKey: string; enabled: boolean }) {
  const map = useMap();
  const previous = useRef<string>();
  useEffect(() => {
    if (!enabled || markers.length === 0 || !shouldFitBounds(previous.current, fitKey)) return;
    previous.current = fitKey;
    if (markers.length === 1) {
      map.setView(markers[0].position, Math.max(map.getZoom(), 12), { animate: false });
    } else {
      map.fitBounds(L.latLngBounds(markers.map((marker) => marker.position)), { padding: [24, 24], maxZoom: 15, animate: false });
    }
  }, [enabled, fitKey, map, markers]);
  return null;
}

function MapControls({
  mode,
  onFullscreen,
  onLocate,
  locationAvailable,
}: {
  mode: MapInteractiveMode;
  onFullscreen: () => void;
  onLocate: () => void;
  locationAvailable: boolean;
}) {
  const { t } = useTranslation();
  const map = useMap();
  if (mode === 'static') return null;
  return (
    <div className="absolute right-3 top-3 z-[500] flex flex-col gap-2">
      <Button type="button" variant="secondary" className="h-11 w-11 p-0 shadow" aria-label={t('map.zoomIn')} onClick={() => map.zoomIn(0.5, { animate: false })}><Plus className="h-5 w-5" /></Button>
      <Button type="button" variant="secondary" className="h-11 w-11 p-0 shadow" aria-label={t('map.zoomOut')} onClick={() => map.zoomOut(0.5, { animate: false })}><Minus className="h-5 w-5" /></Button>
      {locationAvailable && <Button type="button" variant="secondary" className="h-11 w-11 p-0 shadow" aria-label={t('map.myLocation')} onClick={onLocate}><LocateFixed className="h-5 w-5" /></Button>}
      <Button type="button" variant="secondary" className="h-11 w-11 p-0 shadow" aria-label={t('map.fullscreen')} onClick={onFullscreen}><Maximize className="h-5 w-5" /></Button>
    </div>
  );
}

function MapCanvas({
  markers = [],
  selectedMarkerId,
  mode,
  center,
  zoom,
  fitBounds,
  fitKey,
  draggablePin,
  onMarkerSelect,
  onMapClick,
  onMapMoved,
  userLocation,
  clusterMarkers,
  onFullscreen,
  onLocate,
  onHint,
  tileFailed,
  setTileFailed,
}: AppMapProps & {
  mode: MapInteractiveMode;
  onFullscreen: () => void;
  onLocate: () => void;
  onHint: (message: 'wheel' | 'touch') => void;
  tileFailed: boolean;
  setTileFailed: (failed: boolean) => void;
}) {
  const { t } = useTranslation();
  markers = markers ?? [];
  const [currentZoom, setCurrentZoom] = useState(zoom ?? 12);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touchCooperative = mode === 'cooperative';
  const mapCenter = draggablePin?.position
    ?? (userLocation ? [userLocation.lat, userLocation.lng] : center ?? markers[0]?.position ?? DEFAULT_MAP_CENTER);
  const safeCenter = mapCenter as [number, number];

  const visibleMarkers = useMemo(() => {
    if (!clusterMarkers || currentZoom >= 14) return markers;
    const cell = currentZoom <= 9 ? 0.15 : currentZoom <= 11 ? 0.04 : 0.012;
    const buckets = new Map<string, AppMapMarker[]>();
    for (const marker of markers) {
      const key = `${Math.floor(marker.position[0] / cell)}:${Math.floor(marker.position[1] / cell)}`;
      buckets.set(key, [...(buckets.get(key) ?? []), marker]);
    }
    return [...buckets.values()].map((bucket) => bucket.length === 1 ? bucket[0] : ({
      id: `cluster-${bucket.map((item) => item.id).sort().join('-')}`,
      label: `${bucket.length} ${t('map.locations')}`,
      position: [
        bucket.reduce((sum, item) => sum + item.position[0], 0) / bucket.length,
        bucket.reduce((sum, item) => sum + item.position[1], 0) / bucket.length,
      ] as [number, number],
      type: 'cluster',
      secondary: bucket.map((item) => item.label).join(', '),
    }));
  }, [clusterMarkers, currentZoom, markers, t]);

  return (
    <div
      className="relative isolate z-0 h-full min-h-[320px] w-full overflow-hidden rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      style={{ touchAction: touchCooperative ? 'pan-y' : undefined }}
    >
      <MapContainer
        center={safeCenter}
        zoom={zoom ?? 12}
        minZoom={5}
        maxZoom={18}
        maxBounds={ETHIOPIA_BOUNDS}
        maxBoundsViscosity={0.8}
        preferCanvas
        zoomSnap={0.5}
        wheelPxPerZoomLevel={120}
        wheelDebounceTime={35}
        zoomAnimation={!reducedMotion}
        fadeAnimation={!reducedMotion}
        markerZoomAnimation={!reducedMotion}
        scrollWheelZoom={mode === 'full'}
        doubleClickZoom={mode !== 'static'}
        dragging={mode !== 'static'}
        touchZoom={mode !== 'static'}
        keyboard={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution={t('map.attribution')}
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{
            tileload: () => setTileFailed(false),
            tileerror: () => setTileFailed(true),
          }}
        />
        <MapEvents onMapClick={draggablePin?.onChange ?? onMapClick} onMove={onMapMoved} />
        <MapKeyboardController active={mode !== 'static'} label={t('map.ariaLabel')} />
        <MapSizer />
        <LocationUpdater location={userLocation} />
        <BoundsFitter markers={markers} fitKey={fitKey ?? ''} enabled={Boolean(fitBounds)} />
        <CooperativeGestureController active={touchCooperative} onHint={onHint} />
        <ZoomState onChange={setCurrentZoom} />
        <MapControls
          mode={mode}
          onFullscreen={onFullscreen}
          onLocate={onLocate}
          locationAvailable={Boolean(userLocation) || Boolean(onLocate)}
        />
        {draggablePin?.position && <PinMarker position={draggablePin.position} onChange={draggablePin.onChange} />}
        {userLocation && (
          <>
            <Marker position={[userLocation.lat, userLocation.lng]} icon={markerIcon({ id: 'user', position: [userLocation.lat, userLocation.lng], label: '' }, true)} />
            {userLocation.accuracy && <Circle center={[userLocation.lat, userLocation.lng]} radius={userLocation.accuracy} pathOptions={{ color: TYPE_COLORS.user, fillOpacity: 0.1 }} />}
          </>
        )}
        {visibleMarkers.map((marker) => (
          <Marker
            key={marker.id}
            position={marker.position}
            icon={marker.type === 'cluster' ? clusterIcon(Number(marker.label.split(' ')[0])) : markerIcon(marker, marker.id === selectedMarkerId)}
            eventHandlers={{ click: () => onMarkerSelect?.(marker.id) }}
          >
            <Popup closeButton autoPanPadding={[12, 12]} className="app-map-popup">
              <div className="w-[min(220px,70vw)] space-y-2 text-xs">
                {marker.type !== 'cluster' && <SmartImage src={marker.photo} kind={marker.type === 'school' ? 'school' : marker.type === 'madrasa' ? 'madrasa' : marker.type === 'charity' ? 'charity' : 'mosque'} className="w-full rounded-md" aspectRatio="16 / 9" />}
                <p className="font-semibold">{marker.label}</p>
                {marker.secondary && <p className="text-muted-foreground">{marker.secondary}</p>}
                {marker.distanceKm !== undefined && <p className="text-muted-foreground">{marker.distanceKm.toFixed(1)} km</p>}
                {marker.type !== 'cluster' && <p className="capitalize text-muted-foreground">{marker.type ?? ''}{marker.status ? ` · ${marker.status}` : ''}</p>}
                <div className="flex flex-wrap gap-3">
                  {marker.href && <a className="text-primary underline" href={marker.href}>{t('map.open')}</a>}
                  {marker.directionsUrl && <a className="text-primary underline" href={marker.directionsUrl} target="_blank" rel="noreferrer">{t('map.directions')}</a>}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
        {tileFailed && <TileError onRetry={() => setTileFailed(false)} />}
      </MapContainer>
    </div>
  );
}

function ZoomState({ onChange }: { onChange: (zoom: number) => void }) {
  useMapEvents({ zoomend: (event) => onChange(event.target.getZoom()) });
  return null;
}

function MapKeyboardController({ active, label }: { active: boolean; label: string }) {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    container.tabIndex = 0;
    container.setAttribute('aria-label', label);
    container.classList.add('focus-visible:outline', 'focus-visible:outline-2', 'focus-visible:outline-primary');
    const onKeyDown = (event: KeyboardEvent) => {
      if (!active) return;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const direction: Record<string, [number, number]> = {
        ArrowUp: [-100, 0],
        ArrowDown: [100, 0],
        ArrowLeft: [0, -100],
        ArrowRight: [0, 100],
      };
      if (direction[event.key]) {
        event.preventDefault();
        map.panBy(direction[event.key], { animate: !reducedMotion });
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        map.zoomIn(0.5, { animate: !reducedMotion });
      } else if (event.key === '-') {
        event.preventDefault();
        map.zoomOut(0.5, { animate: !reducedMotion });
      }
    };
    container.addEventListener('keydown', onKeyDown);
    return () => container.removeEventListener('keydown', onKeyDown);
  }, [active, label, map]);
  return null;
}

function TileError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();
  const map = useMap();
  return (
    <div className="absolute bottom-10 left-1/2 z-[500] flex -translate-x-1/2 items-center gap-2 rounded-md bg-card px-3 py-2 text-xs shadow">
      <span>{t('map.tilesFailed')}</span>
      <button type="button" className="underline" onClick={() => { onRetry(); map.eachLayer((layer) => { if (layer instanceof L.TileLayer) layer.redraw(); }); }}>{t('map.retry')}</button>
    </div>
  );
}

export default function AppMap({
  markers = [],
  selectedMarkerId,
  interactiveMode = 'cooperative',
  heightClassName = 'h-[60vh] min-h-[320px]',
  center,
  zoom,
  fitBounds = false,
  fitKey,
  draggablePin,
  onMarkerSelect,
  onMapClick,
  onMapMoved,
  userLocation,
  clusterMarkers = false,
}: AppMapProps) {
  const { t } = useTranslation();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [hint, setHint] = useState<'wheel' | 'touch'>();
  const [fullscreen, setFullscreen] = useState(false);
  const [locationOverride, setLocationOverride] = useState<typeof userLocation>();
  const location = locationOverride ?? userLocation;
  const [tileFailed, setTileFailed] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const previousBodyOverflow = useRef('');
  const hintTimer = useRef<number>();
  const resolvedFitKey = fitKey ?? markers.map((marker) => `${marker.id}:${marker.position.join(',')}`).sort().join('|');

  const showHint = useCallback((message: 'wheel' | 'touch') => {
    window.clearTimeout(hintTimer.current);
    setHint(message);
    hintTimer.current = window.setTimeout(() => setHint(undefined), 1200);
  }, []);

  const openFullscreen = useCallback(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
    previousBodyOverflow.current = document.body.style.overflow;
    setFullscreen(true);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => closeRef.current?.focus());
  }, []);
  const closeFullscreen = useCallback(() => {
    setFullscreen(false);
    document.body.style.overflow = previousBodyOverflow.current;
    requestAnimationFrame(() => previousFocus.current?.focus());
  }, []);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeFullscreen();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeFullscreen, fullscreen]);

  useEffect(() => () => { document.body.style.overflow = previousBodyOverflow.current; }, []);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error(t('map.locationFailed'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => setLocationOverride({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
      }),
      () => toast.error(t('map.locationFailed')),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [t]);

  const mapProps = {
    markers,
    selectedMarkerId,
    center,
    zoom,
    fitBounds,
    fitKey: resolvedFitKey,
    draggablePin,
    onMarkerSelect,
    onMapClick,
    onMapMoved,
    userLocation: location,
    clusterMarkers,
  };

  return (
    <>
      <div ref={wrapperRef} className={`relative isolate z-0 ${heightClassName}`}>
        <MapCanvas
          {...mapProps}
          mode={interactiveMode}
          onFullscreen={openFullscreen}
          onLocate={locate}
          onHint={showHint}
          tileFailed={tileFailed}
          setTileFailed={setTileFailed}
        />
        {interactiveMode === 'static' && <Button type="button" variant="secondary" className="absolute bottom-3 right-3 z-[500] min-h-11 shadow" onClick={openFullscreen}>{t('map.openMap')}</Button>}
        {interactiveMode !== 'full' && hint && <div role="status" className="pointer-events-none absolute bottom-3 left-1/2 z-[500] -translate-x-1/2 rounded-md bg-card/95 px-3 py-2 text-xs shadow">{hint === 'touch' ? t('map.touchHint') : t('map.wheelHint', { modifier: /Mac|iPhone|iPad/i.test(navigator.platform) ? '⌘' : 'Ctrl' })}</div>}
      </div>
      {fullscreen && (
        <div className="fixed inset-0 z-[100] bg-background p-3" role="dialog" aria-modal="true" aria-label={t('map.fullscreen')}>
          <div
            className="absolute inset-0"
            onKeyDown={(event) => {
              if (event.key !== 'Tab') return;
              const focusable = event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])');
              if (focusable.length === 0) return;
              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }}
          >
            <Button ref={closeRef} type="button" variant="secondary" className="absolute right-6 top-6 z-[600] h-11 w-11 p-0" aria-label={t('common.close')} onClick={closeFullscreen}><X className="h-5 w-5" /></Button>
          <MapCanvas
            {...mapProps}
            mode="full"
            onFullscreen={closeFullscreen}
            onLocate={locate}
            onHint={showHint}
            tileFailed={tileFailed}
            setTileFailed={setTileFailed}
          />
          </div>
        </div>
      )}
    </>
  );
}
