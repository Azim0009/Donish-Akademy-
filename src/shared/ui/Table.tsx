import type { ReactNode } from 'react';
import clsx from 'clsx';
import { EmptyState } from './EmptyState';

export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  /** скрыть на маленьких экранах */
  hideOnMobile?: boolean;
}

interface Props<T> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyTitle?: string;
  /** какая колонка на телефоне идёт заголовком карточки (по умолчанию первая) */
  mobileTitle?: string;
}

export function Table<T>({ columns, rows, rowKey, onRowClick, emptyTitle = '—', mobileTitle }: Props<T>) {
  if (!rows.length) return <EmptyState title={emptyTitle} />;
  // на телефоне строка — карточка: первая колонка заголовком, остальные подписанными значениями
  const first = columns.find((c) => c.key === mobileTitle) ?? columns[0];
  const rest = columns.filter((c) => c !== first);
  const lastCol = rest[rest.length - 1];
  const actionCol = lastCol && !lastCol.header ? lastCol : undefined;
  const mobileCols = rest.filter((c) => !c.hideOnMobile && c !== actionCol);
  return (
    <>
      <ul className="divide-y divide-line md:hidden">
        {rows.map((row) => (
          <li
            key={rowKey(row)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={clsx('py-3', onRowClick && 'cursor-pointer active:bg-sunken/60')}
          >
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">{first.cell(row)}</div>
              {actionCol && (
                <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                  {actionCol.cell(row)}
                </div>
              )}
            </div>
            {mobileCols.length > 0 && (
              <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px]">
                {mobileCols.map((c) => (
                  <div key={c.key} className="min-w-0 first:flex-1 first:basis-36">
                    {c.header ? <dt className="text-2xs text-muted">{c.header}</dt> : null}
                    <dd className="min-w-0">{c.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>
      <div className="scroll-thin -mx-5 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="border-y border-line bg-sunken/60 text-left text-[12px] font-medium text-muted">
              {columns.map((c) => (
                <th key={c.key} className={clsx('px-5 py-2.5 font-medium', c.hideOnMobile && 'hidden md:table-cell', c.className)}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={clsx('border-b border-line last:border-0', onRowClick && 'cursor-pointer hover:bg-sunken/50')}
              >
                {columns.map((c) => (
                  <td key={c.key} className={clsx('px-5 py-3 align-middle', c.hideOnMobile && 'hidden md:table-cell', c.className)}>
                    {c.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
