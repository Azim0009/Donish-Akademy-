import { useTranslation } from 'react-i18next';
import { CircleMarker, MapContainer, useMapEvents } from 'react-leaflet';
import { MapTiles, TJ_CENTER, TJ_ZOOM } from './mapBase';

type Point = [number, number] | null;

function ClickToPick({ onPick }: { onPick: (p: [number, number]) => void }) {
  useMapEvents({ click: (e) => onPick([+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)]) });
  return null;
}

/** Точка филиала: клик по карте — поставить/передвинуть точку */
export function LocationPicker({ value, onChange }: { value: Point; onChange: (p: Point) => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2">
      <div className="relative z-0 h-72 overflow-hidden rounded-ctl border border-line">
        <MapContainer center={value ?? TJ_CENTER} zoom={value ? 13 : TJ_ZOOM} className="h-full w-full" scrollWheelZoom>
          <MapTiles />
          <ClickToPick onPick={onChange} />
          {value && (
            <CircleMarker
              center={value}
              radius={9}
              pathOptions={{ className: 'fill-brand stroke-white', fillOpacity: 1, weight: 3 }}
            />
          )}
        </MapContainer>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="flex-1">
          {value ? `${t('branch.locationSet')}: ${value[0]}, ${value[1]}` : t('branch.locationHint')}
        </span>
        {value && (
          <button type="button" className="text-danger hover:underline" onClick={() => onChange(null)}>
            {t('branch.locationClear')}
          </button>
        )}
      </div>
    </div>
  );
}
