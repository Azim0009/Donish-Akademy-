import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Link } from 'react-router-dom';
import { FiArrowDownRight, FiArrowUpRight } from 'react-icons/fi';
import { Card } from './Card';

interface Props {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  delta?: number; // % изменения
  hint?: string;
  tone?: 'brand' | 'amber' | 'info' | 'danger';
  /** Карточка-ссылка: нажал — открылся нужный раздел */
  to?: string;
  /** Компактная плитка: на телефоне меньше отступы, без иконки (для 3 плиток в ряд) */
  dense?: boolean;
}

const tones = {
  brand: 'bg-brand-soft text-brand-strong',
  amber: 'bg-amber-soft text-amber',
  info: 'bg-info-soft text-info',
  danger: 'bg-danger-soft text-danger',
};

export function StatCard({ label, value, icon, delta, hint, tone = 'brand', to, dense }: Props) {
  const card = (
    <Card className={clsx('flex h-full flex-col', dense ? 'gap-1.5 p-3 sm:gap-3 sm:p-5' : 'gap-3 p-5', to && 'transition-colors hover:border-brand/60 hover:bg-sunken')}>
      <div className="flex items-center justify-between gap-2">
        <span className={clsx(dense ? 'text-xs leading-tight sm:text-[13px]' : 'text-[13px]', 'text-muted')}>{label}</span>
        {icon && <span className={clsx('h-9 w-9 items-center justify-center rounded-ctl text-lg', dense ? 'hidden sm:flex' : 'flex', tones[tone])}>{icon}</span>}
      </div>
      <div className={clsx('h-display leading-none', dense ? 'text-lg sm:text-[26px]' : 'text-[26px]')}>{value}</div>
      {(delta !== undefined || hint) && (
        <div className="flex items-center gap-1.5 text-[13px]">
          {delta !== undefined && (
            <span className={clsx('inline-flex items-center font-medium', delta >= 0 ? 'text-brand-strong' : 'text-danger')}>
              {delta >= 0 ? <FiArrowUpRight /> : <FiArrowDownRight />}
              {Math.abs(delta)}%
            </span>
          )}
          {hint && <span className="text-muted">{hint}</span>}
        </div>
      )}
    </Card>
  );
  return to ? (
    <Link to={to} aria-label={label} className="block rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
      {card}
    </Link>
  ) : (
    card
  );
}
