import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

export const DEFAULT_MAP_CENTER: [number, number] = [11.5936, 37.3908]; // Bahir Dar

export const PIN_ICON = L.divIcon({
  className: 'majlis-map-pin',
  html: `<div style="width:28px;height:28px;border-radius:9999px;background:#0F5B4D;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#C9A24B;"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export function clusterIcon(count: number) {
  return L.divIcon({
    className: 'majlis-map-cluster',
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:#0F5B4D;color:#ffffff;border:2px solid #C9A24B;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.28);">${count}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}
