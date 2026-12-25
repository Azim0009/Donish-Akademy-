import { useState } from 'react';
import { generatePath, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiAlertCircle, FiCreditCard, FiDollarSign, FiPercent } from 'react-icons/fi';
import clsx from 'clsx';
import { PATHS } from '@/core/config/paths';
import { formatCompact, formatMoney, formatNumber } from '@/core/utils/format';
import { branchStatusTone } from '@/shared/lib/statusTone';
import { Badge, ErrorState, Loader, PageHeader, ProgressBar, Section, StatCard } from '@/shared/ui';
import { CompareBarChart, TrendChart } from '@/shared/charts/Charts';
import { useFinance, type Period } from '../api/superAdminApi';
import { KpiCard } from '@/shared/components/dashboard/KpiCard';
import { PeriodPicker } from '@/shared/components/dashboard/PeriodPicker';

/** Финансы сети: выручка всех филиалов, сравнение с прошлым периодом, оплаты по дням */
export default function FinancePage() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<Period>(30);
  const { data, isLoading, isError, refetch } = useFinance(period);

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;
  const vs = t('dashboard.vsPrev', { count: period });
  const max = Math.max(1, ...data.branches.map((b) => b.revenue));

  return (
    <>
      <PageHeader
        title={t('pages.superAdmin.finance')}
        description={t('finance.description')}
        actions={<PeriodPicker value={period} onChange={setPeriod} />}
      />
      <p className="mb-3 rounded-ctl bg-amber-soft px-3 py-2 text-xs text-amber sm:mb-4 sm:px-4 sm:py-3 sm:text-[13px]">
        {t('finance.demoNote')}
      </p>

      <div className="grid grid-cols-2 gap-2 sm:hidden">
        <StatCard dense label={t('finance.revenue')} value={formatMoney(data.total)} delta={data.delta} hint={vs} />
        <StatCard dense label={t('finance.avgCheck')} value={formatMoney(data.avgCheck)} />
        <StatCard dense label={t('finance.paidShare')} value={`${data.paidShare}%`} />
        <StatCard dense label={t('finance.debtors')} value={formatNumber(data.debtors)} />
      </div>
      <div className="hidden grid-cols-1 gap-3 min-[460px]:grid-cols-2 sm:grid xl:grid-cols-4 xl:gap-4">
        <KpiCard
          icon={<FiDollarSign />}
          label={t('finance.revenue')}
          value={formatMoney(data.total)}
          delta={data.delta}
          hint={vs}
        />
        <KpiCard
          icon={<FiCreditCard />}
          label={t('finance.avgCheck')}
          value={formatMoney(data.avgCheck)}
        />
        <KpiCard icon={<FiPercent />} label={t('finance.paidShare')} value={`${data.paidShare}%`} />
        <KpiCard
          icon={<FiAlertCircle />}
          label={t('finance.debtors')}
          value={formatNumber(data.debtors)}
        />
      </div>

      <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 xl:grid-cols-2 xl:gap-5">
        <Section title={t('finance.byDay')}>
          <TrendChart
            data={data.daily}
            xKey="label"
            yKey="revenue"
            name={t('finance.revenue')}
            height={260}
            yFormat={formatCompact}
          />
        </Section>
        <Section title={t('finance.compare')}>
          <CompareBarChart
            data={data.branches.filter((b) => b.revenue || b.previous)}
            xKey="name"
            bars={[
              { key: 'revenue', name: t('finance.current') },
              { key: 'previous', name: t('finance.previous'), muted: true },
            ]}
            height={260}
            yFormat={formatCompact}
          />
        </Section>
      </div>

      <Section title={t('finance.byBranch')} className="mt-3 sm:mt-4" bodyClassName="px-0 pb-2">
        <ul className="divide-y divide-line md:hidden">
          {data.branches.map((b, i) => (
            <li key={b.branchId} className="px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="w-5 text-sm text-muted">{i + 1}</span>
                <Link
                  to={generatePath(PATHS.superAdmin.branch, { branchId: b.branchId })}
                  className="min-w-0 flex-1 truncate font-medium hover:text-brand-strong"
                >
                  {b.name}
                </Link>
                <Badge tone={branchStatusTone[b.status]}>{t(`branchStatus.${b.status}`)}</Badge>
              </div>
              <div className="mt-1 flex items-center justify-between gap-3 pl-7 text-sm">
                <span className="tabular-nums">{formatMoney(b.revenue)}</span>
                <span
                  className={clsx(
                    'text-xs font-semibold tabular-nums',
                    b.delta >= 0 ? 'text-brand-strong' : 'text-danger',
                  )}
                >
                  {b.revenue || b.previous ? `${b.delta >= 0 ? '+' : ''}${b.delta}%` : '—'}
                </span>
                <span className="text-xs tabular-nums text-muted">
                  {formatNumber(b.paidStudents)} / {formatNumber(b.students)}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="border-y border-line bg-sunken/60 text-left text-xs text-muted">
                <th className="px-5 py-2.5 font-medium">#</th>
                <th className="px-3 py-2.5 font-medium">{t('branch.branch')}</th>
                <th className="px-3 py-2.5 font-medium">{t('finance.revenue')}</th>
                <th className="px-3 py-2.5 text-right font-medium">{t('finance.change')}</th>
                <th className="px-3 py-2.5 text-right font-medium">{t('finance.paid')}</th>
                <th className="px-5 py-2.5 text-right font-medium">{t('dashboard.status')}</th>
              </tr>
            </thead>
            <tbody>
              {data.branches.map((b, i) => (
                <tr key={b.branchId} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 text-muted">{i + 1}</td>
                  <td className="px-3 py-3 font-medium">
                    <Link
                      to={generatePath(PATHS.superAdmin.branch, { branchId: b.branchId })}
                      className="hover:text-brand-strong"
                    >
                      {b.name}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-32 shrink-0 whitespace-nowrap tabular-nums">
                        {formatMoney(b.revenue)}
                      </span>
                      <ProgressBar
                        value={(b.revenue / max) * 100}
                        className="hidden w-full max-w-[220px] sm:block"
                      />
                    </div>
                  </td>
                  <td
                    className={clsx(
                      'px-3 py-3 text-right font-semibold tabular-nums',
                      b.delta >= 0 ? 'text-brand-strong' : 'text-danger',
                    )}
                  >
                    {b.revenue || b.previous ? `${b.delta >= 0 ? '+' : ''}${b.delta}%` : '—'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-muted">
                    {formatNumber(b.paidStudents)} / {formatNumber(b.students)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Badge tone={branchStatusTone[b.status]}>{t(`branchStatus.${b.status}`)}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
