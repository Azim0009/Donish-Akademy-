import { useNavigate, generatePath } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CircleMarker, MapContainer, Tooltip } from 'react-leaflet';
import clsx from 'clsx';
import type { Branch, BranchStatus } from '@/core/types/models';
import { PATHS } from '@/core/config/paths';
import { formatMoney, formatNumber } from '@/core/utils/format';
import { branchPoint, MapTiles, TJ_CENTER, TJ_ZOOM } from '@/shared/components/map/mapBase';

const DOT: Record<BranchStatus, string> = {
  active: 'fill-brand',
  suspended: 'fill-muted',
  draft: 'fill-amber',
  archived: 'fill-muted',
};

type MapBranch = Branch & { revenue?: number };

/** Настоящая карта филиалов (OpenStreetMap): точки по статусу, наведение — подсказка, клик — открыть филиал */
export function BranchMap({ branches }: { branches: MapBranch[] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const placed = branches.map((b) => ({ b, p: branchPoint(b) })).filter((x) => x.p !== null);
  const missing = branches.length - placed.length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <Legend cls="bg-brand" label={t('dashboard.mapActive')} />
        <Legend cls="bg-muted" label={t('dashboard.mapInactive')} />
        <Legend cls="bg-amber" label={t('dashboard.mapModeration')} />
      </div>
      <div className="relative z-0 aspect-[700/505] overflow-hidden rounded-ctl border border-line">
        <MapContainer center={TJ_CENTER} zoom={TJ_ZOOM} className="h-full w-full" scrollWheelZoom={false}>
          <MapTiles />
          {placed.map(({ b, p }) => (
            <CircleMarker
              key={b.id}
              center={p!}
              radius={8}
              pathOptions={{ className: clsx(DOT[b.status], 'stroke-white'), fillOpacity: 1, weight: 3 }}
              eventHandlers={{ click: () => navigate(generatePath(PATHS.superAdmin.branch, { branchId: b.id })) }}
            >
              <Tooltip direction="top" offset={[0, -8]}>
                <b>{b.name}</b>
                <br />
                {t('dashboard.studentsN', { n: formatNumber(b.studentsCount) })}
                {b.revenue !== undefined && ` · ${formatMoney(b.revenue)}`}
              </Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
      {missing > 0 && <p className="text-xs text-muted">{t('dashboard.mapNoPoint', { count: missing })}</p>}
    </div>
  );
}

const Legend = ({ cls, label }: { cls: string; label: string }) => (
  <span className="inline-flex items-center gap-1.5">
    <span className={clsx('h-2 w-2 rounded-full', cls)} />
    {label}
  </span>
);
