import 'leaflet/dist/leaflet.css';
import { TileLayer } from 'react-leaflet';
import { useThemeStore } from '@/core/theme/themeStore';

/** Центр Таджикистана и масштаб, чтобы была видна вся страна */
export const TJ_CENTER: [number, number] = [38.86, 71.0];
export const TJ_ZOOM = 6;

/**
 * Подложка карты: OpenStreetMap в оформлении CARTO (бесплатно, без ключа).
 * Тёмная тема сайта — тёмная карта, светлая — светлая.
 */
export function MapTiles() {
  const theme = useThemeStore((s) => s.theme);
  const style = theme === 'dark' ? 'dark_all' : 'light_all';
  return (
    <TileLayer
      key={style}
      url={`https://{s}.basemaps.cartocdn.com/${style}/{z}/{x}/{y}{r}.png`}
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
      subdomains="abcd"
      maxZoom={19}
    />
  );
}

// Филиалы без точки на карте: ставим по городу из названия (пока SuperAdmin не отметил точно)
const CITIES: [RegExp, [number, number]][] = [
  [/душанбе|dushanbe/i, [38.5598, 68.787]],
  [/худжанд|khujand/i, [40.2826, 69.6222]],
  [/бохтар|bokhtar|курган/i, [37.8364, 68.7809]],
  [/куляб|кулоб|kulob/i, [37.9146, 69.7845]],
  [/истаравшан|istaravshan/i, [39.9108, 69.0064]],
  [/хорог|khorog/i, [37.4897, 71.553]],
  [/пенджикент|панджакент|panjakent/i, [39.4952, 67.6093]],
];

export function branchPoint(b: { name: string; latitude?: number | null; longitude?: number | null }) {
  if (b.latitude != null && b.longitude != null) return [b.latitude, b.longitude] as [number, number];
  return CITIES.find(([re]) => re.test(b.name))?.[1] ?? null;
}
