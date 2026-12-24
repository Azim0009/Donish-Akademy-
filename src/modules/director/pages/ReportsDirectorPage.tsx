import { useState } from 'react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiAlertTriangle, FiChevronRight, FiPlus, FiSend } from 'react-icons/fi';
import clsx from 'clsx';
import { PATHS } from '@/core/config/paths';
import { formatDate, formatMonth, formatMoney, formatPeriod } from '@/core/utils/format';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import { useCreateReport, useMyReports } from '@/shared/api/reportsApi';
import { lastMonths, profit, reportStatusTone, totalExpenses } from '@/shared/lib/reports';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Loader,
  Modal,
  PageHeader,
  toast,
} from '@/shared/ui';
import { AccountantReportsSection } from '../components/AccountantReportsSection';

/** «2026-12-04» по местному времени */
const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Отчёты директора: каждый месяц — цифры филиала, финансы и итоги. Отправляются SuperAdmin */
export default function ReportsDirectorPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch } = useMyReports();
  const [open, setOpen] = useState(false);
  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;

  const current = lastMonths(1)[0];
  // последний отчёт за текущий месяц (их может быть несколько — директор отправляет, когда нужно)
  const cur = data.find((r) => r.month === current);

  return (
    <>
      <PageHeader
        title={t('pages.director.reports')}
        description={t('reports.directorDesc')}
        actions={
          <Button leftIcon={<FiPlus />} onClick={() => setOpen(true)}>
            {t('reports.new')}
          </Button>
        }
      />

      <AccountantReportsSection />

      {(!cur || cur.status === 'draft' || cur.status === 'returned') && (
        <div
          className={clsx(
            'mb-3 flex flex-wrap items-center gap-3 rounded-card border px-4 py-3 sm:mb-4',
            cur?.status === 'returned'
              ? 'border-amber/30 bg-amber-soft'
              : 'border-info/20 bg-info-soft',
          )}
        >
          <FiAlertTriangle className={cur?.status === 'returned' ? 'text-amber' : 'text-info'} />
          <p className="min-w-0 flex-1 text-sm">
            {cur?.status === 'returned'
              ? t('reports.bannerReturned', { month: formatMonth(current) })
              : t('reports.bannerMissing', { month: formatMonth(current) })}
          </p>
          {cur ? (
            <Link to={generatePath(PATHS.director.report, { reportId: cur.id })}>
              <Button size="sm">{t('reports.openBtn')}</Button>
            </Link>
          ) : (
            <Button size="sm" onClick={() => setOpen(true)}>
              {t('reports.new')}
            </Button>
          )}
        </div>
      )}

      {data.length === 0 ? (
        <Card className="p-4 sm:p-6">
          <EmptyState icon={<FiSend />} title={t('reports.empty')} />
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {data.map((r) => (
            <Link key={r.id} to={generatePath(PATHS.director.report, { reportId: r.id })}>
              <Card className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 transition-colors hover:border-brand/40 sm:p-5">
                <div className="min-w-[160px] flex-1">
                  <p className="font-semibold">{formatPeriod(r.dateFrom, r.dateTo)}</p>
                  <p className="text-xs text-muted">
                    {t('reports.createdAt', { date: formatDate(r.createdAt) })} ·{' '}
                    {r.sentAt
                      ? t('reports.sentAt', { date: formatDate(r.sentAt) })
                      : t('reports.notSent')}
                  </p>
                </div>
                <Num label={t('reports.income')} value={formatMoney(r.income)} />
                <Num label={t('reports.expenses')} value={formatMoney(totalExpenses(r))} />
                <Num label={t('reports.profit')} value={formatMoney(profit(r))} strong />
                <Badge tone={reportStatusTone[r.status]}>{t(`reports.status.${r.status}`)}</Badge>
                <FiChevronRight className="hidden text-muted sm:block" />
              </Card>
            </Link>
          ))}
        </div>
      )}

      {open && <NewReportModal onClose={() => setOpen(false)} />}
    </>
  );
}

const Num = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <div className="min-w-0 flex-1 basis-24 sm:min-w-[110px] sm:flex-none">
    <p className="text-xs text-muted">{label}</p>
    <p className={clsx('whitespace-nowrap text-sm tabular-nums', strong && 'font-semibold')}>
      {value}
    </p>
  </div>
);

function NewReportModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const today = isoDay(new Date());
  // по умолчанию — с 1-го числа текущего месяца по сегодня, как у бухгалтера
  const [period, setPeriod] = useState({ dateFrom: today.slice(0, 8) + '01', dateTo: today });
  const periodError =
    !period.dateFrom || !period.dateTo
      ? t('accReports.pickDates')
      : period.dateFrom > period.dateTo
        ? t('accReports.fromAfterTo')
        : period.dateTo > today
          ? t('accReports.toFuture')
          : '';
  const create = useCreateReport();
  const submit = () =>
    create.mutate(period, {
      onSuccess: (r) => navigate(generatePath(PATHS.director.report, { reportId: r.id })),
      onError: (e) => toast(getApiErrorMessage(e), 'error'),
    });
  return (
    <Modal
      open
      onClose={onClose}
      title={t('reports.new')}
      description={t('reports.newHint')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submit} loading={create.isPending} disabled={!!periodError}>
            {t('reports.create')}
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label={t('accReports.dateFrom')}
          type="date"
          max={today}
          value={period.dateFrom}
          onChange={(e) => setPeriod((p) => ({ ...p, dateFrom: e.target.value }))}
        />
        <Input
          label={t('accReports.dateTo')}
          type="date"
          max={today}
          value={period.dateTo}
          onChange={(e) => setPeriod((p) => ({ ...p, dateTo: e.target.value }))}
          error={periodError || undefined}
        />
      </div>
    </Modal>
  );
}
