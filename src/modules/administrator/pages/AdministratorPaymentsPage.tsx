import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FiAlertCircle,
  FiCamera,
  FiCheckCircle,
  FiDollarSign,
  FiFileText,
  FiMessageCircle,
  FiPlus,
  FiSearch,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import type { Payment, PaymentMethod, PaymentRow, PaymentState } from '@/core/types/models';
import { formatDateTime, formatMonth, formatMoney } from '@/core/utils/format';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import { whatsappLink } from '@/shared/lib/credentials';
import { PAYMENT_METHODS, paymentStateTone } from '@/shared/lib/payments';
import { lastMonths } from '@/shared/lib/reports';
import { KpiCard } from '@/shared/components/dashboard/KpiCard';
import { ReceiptModal } from '@/shared/components/receipt/ReceiptModal';
import { compressImage } from '@/shared/lib/image';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  Loader,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
  toast,
} from '@/shared/ui';
import { useAcceptPayment, usePayments } from '../api/administratorApi';

type Filter = 'all' | PaymentState;

/**
 * Оплаты учеников за месяц: кто оплатил, кто частично, кто должен.
 * «Принять оплату» → чек в WhatsApp. Должнику — напоминание в WhatsApp.
 */
export default function AdministratorPaymentsPage() {
  const { t } = useTranslation();
  const [month, setMonth] = useState(lastMonths(1)[0]);
  const [filter, setFilter] = useState<Filter>('unpaid');
  const [search, setSearch] = useState('');
  const [paying, setPaying] = useState<PaymentRow | null>(null);
  const [receiptsOf, setReceiptsOf] = useState<PaymentRow | null>(null);
  const { data, isLoading, isError, refetch } = usePayments(month);

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;

  const q = search.trim().toLowerCase();
  const rows = data.rows
    .filter((r) => filter === 'all' || r.state === filter)
    .filter((r) => !q || `${r.name} ${r.phone} ${r.groupName ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => a.paid - b.paid || a.name.localeCompare(b.name));
  const count = (f: Filter) => data.rows.filter((r) => f === 'all' || r.state === f).length;
  const debt = data.expected - data.collected;

  return (
    <>
      <PageHeader
        title={t('pages.administrator.payments')}
        description={t('payments.description', { fee: formatMoney(data.fee) })}
        actions={
          <Select
            aria-label={t('reports.month')}
            className="w-48"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            options={lastMonths(3).map((m) => ({ value: m, label: formatMonth(m) }))}
          />
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-2 sm:hidden">
        <StatCard dense label={t('payments.collected')} value={formatMoney(data.collected)} />
        <StatCard dense label={t('payments.debt')} value={formatMoney(Math.max(0, debt))} />
        <StatCard dense label={t('payments.paidCount')} value={`${count('paid')} / ${data.rows.length}`} />
        <StatCard dense label={t('payments.debtors')} value={String(count('unpaid') + count('partial'))} />
      </div>
      <div className="mb-4 hidden grid-cols-1 gap-3 sm:grid min-[460px]:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={<FiDollarSign />}
          label={t('payments.collected')}
          value={formatMoney(data.collected)}
        />
        <KpiCard
          icon={<FiAlertCircle />}
          label={t('payments.debt')}
          value={formatMoney(Math.max(0, debt))}
        />
        <KpiCard
          icon={<FiCheckCircle />}
          label={t('payments.paidCount')}
          value={`${count('paid')} / ${data.rows.length}`}
        />
        <KpiCard
          icon={<FiUsers />}
          label={t('payments.debtors')}
          value={String(count('unpaid') + count('partial'))}
        />
      </div>
      <div className="mb-3 flex items-center gap-3 sm:mb-4">
        <ProgressBar
          value={(data.collected / Math.max(1, data.expected)) * 100}
          className="flex-1"
        />
        <span className="whitespace-nowrap text-sm text-muted">
          {Math.round((data.collected / Math.max(1, data.expected)) * 100)}%
        </span>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex flex-col gap-2 sm:mb-4 sm:gap-3 lg:flex-row lg:items-center">
          <div className="-mx-1 overflow-x-auto px-1">
            <Tabs<Filter>
              value={filter}
              onChange={setFilter}
              tabs={(['unpaid', 'partial', 'paid', 'all'] as Filter[]).map((f) => ({
                value: f,
                label: t(`payments.state.${f}`),
                count: count(f),
              }))}
            />
          </div>
          <Input
            aria-label={t('common.search')}
            placeholder={t('administrator.searchStudents')}
            leftIcon={<FiSearch />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="lg:ml-auto lg:w-64"
          />
        </div>
        {rows.length === 0 ? (
          <EmptyState
            title={filter === 'unpaid' ? t('payments.noDebtors') : t('common.nothingFound')}
          />
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {rows.map((r) => (
              <li key={r.studentId} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                <Avatar name={r.name} size={36} />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{r.name}</span>
                    <Badge tone={paymentStateTone[r.state]}>{t(`payments.state.${r.state}`)}</Badge>
                  </p>
                  <p className="truncate text-xs text-muted">
                    {r.phone} · {r.groupName ?? t('users.noGroup')}
                    {r.payments[0] &&
                      ` · ${t('payments.lastPaid', { date: formatDateTime(r.payments[0].createdAt) })}`}
                  </p>
                </div>
                <span className="pl-12 text-sm tabular-nums sm:w-32 sm:pl-0 sm:text-right">
                  <b>{formatMoney(r.paid)}</b>
                  <span className="text-muted"> / {data.fee}</span>
                </span>
                <div className="ml-auto flex gap-1">
                  {r.state !== 'paid' && (
                    <a
                      href={whatsappLink(
                        r.phone,
                        t('payments.remindText', {
                          name: r.name.split(' ')[1] ?? r.name,
                          month: formatMonth(month),
                          sum: formatMoney(data.fee - r.paid),
                        }),
                      )}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={t('payments.remind')}
                    >
                      <IconButton label={t('payments.remind')} tabIndex={-1}>
                        <FiMessageCircle />
                      </IconButton>
                    </a>
                  )}
                  {r.payments.length > 0 && (
                    <IconButton label={t('receipt.list')} onClick={() => setReceiptsOf(r)}>
                      <FiFileText />
                    </IconButton>
                  )}
                  {r.state !== 'paid' && (
                    <Button size="sm" leftIcon={<FiPlus />} onClick={() => setPaying(r)}>
                      {t('payments.accept')}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {receiptsOf && <ReceiptsListModal row={receiptsOf} fee={data.fee} onClose={() => setReceiptsOf(null)} />}
      {paying && (
        <AcceptPaymentModal
          row={paying}
          month={month}
          fee={data.fee}
          onClose={() => setPaying(null)}
        />
      )}
    </>
  );
}

/** Сколько было оплачено за месяц на момент этой оплаты (для квитанции) */
const paidUpTo = (payments: Payment[], p: Payment) =>
  payments
    .filter((x) => x.month === p.month && x.createdAt <= p.createdAt)
    .reduce((sum, x) => sum + x.amount, 0);

/** Все квитанции ученика за месяц */
function ReceiptsListModal({ row, fee, onClose }: { row: PaymentRow; fee: number; onClose: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<Payment | null>(null);
  if (open)
    return (
      <ReceiptModal
        payment={open}
        fee={fee}
        paidTotal={paidUpTo(row.payments, open)}
        phone={row.phone}
        onClose={() => setOpen(null)}
      />
    );
  return (
    <Modal
      open
      onClose={onClose}
      title={t('receipt.list')}
      description={row.name}
      footer={<Button onClick={onClose}>{t('common.close')}</Button>}
    >
      <ul className="flex flex-col divide-y divide-line">
        {row.payments.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {p.receiptNo} · {formatMoney(p.amount)}
              </p>
              <p className="text-xs text-muted">
                {formatDateTime(p.createdAt)} · {t(`payments.methods.${p.method}`)}
                {p.checkPhoto && ` · ${t('receipt.withCheck')}`}
              </p>
            </div>
            <Button size="sm" variant="secondary" leftIcon={<FiFileText />} onClick={() => setOpen(p)}>
              {t('receipt.open')}
            </Button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/** Принять оплату: сумма, способ, фото чека (для перевода — обязательно), потом квитанция */
function AcceptPaymentModal({
  row,
  month,
  fee,
  onClose,
}: {
  row: PaymentRow;
  month: string;
  fee: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const accept = useAcceptPayment();
  const [amount, setAmount] = useState(String(Math.max(0, fee - row.paid)));
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<Payment | null>(null);
  const n = Number(amount);
  const bad = !(n > 0) || n > 100000;
  const needPhoto = method === 'transfer' && !photo;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast(t('receipt.onlyImage'), 'error');
    setPhotoBusy(true);
    try {
      setPhoto(await compressImage(file));
    } catch {
      toast(t('receipt.onlyImage'), 'error');
    } finally {
      setPhotoBusy(false);
    }
  };

  const submit = () => {
    setTried(true);
    if (bad || needPhoto) return;
    accept.mutate(
      { studentId: row.studentId, month, amount: n, method, note, checkPhoto: method === 'cash' ? null : photo },
      {
        onSuccess: (p) => {
          toast(t('payments.accepted', { sum: formatMoney(p.amount) }), 'success');
          setDone(p);
        },
        onError: (e) => toast(getApiErrorMessage(e), 'error'),
      },
    );
  };

  if (done)
    return (
      <ReceiptModal payment={done} fee={fee} paidTotal={row.paid + done.amount} phone={row.phone} onClose={onClose} />
    );

  return (
    <Modal
      open
      onClose={onClose}
      title={t('payments.accept')}
      description={`${row.name} · ${formatMonth(month)} · ${t('payments.alreadyPaid', { sum: formatMoney(row.paid), fee: formatMoney(fee) })}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submit} disabled={bad || photoBusy} loading={accept.isPending}>
            {t('payments.accept')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t('payments.amount')}
            type="number"
            min={1}
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={amount && bad ? t('payments.badAmount') : undefined}
            hint="TJS"
          />
          <Select
            label={t('payments.method')}
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`payments.methods.${m}`) }))}
          />
        </div>
        {method !== 'cash' && (
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium">
              {t('receipt.checkPhoto')}
              {method === 'transfer' && <span className="text-danger"> *</span>}
            </span>
            {photo ? (
              <div className="relative w-fit">
                <img src={photo} alt={t('receipt.checkPreview')} className="max-h-48 rounded-ctl border border-line object-contain" />
                <IconButton
                  label={t('receipt.removePhoto')}
                  onClick={() => setPhoto(null)}
                  className="absolute right-1 top-1 bg-surface/90"
                >
                  <FiX />
                </IconButton>
              </div>
            ) : (
              <label
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-ctl border-2 border-dashed px-4 py-5 text-center text-sm transition-colors hover:border-brand hover:bg-brand-soft/40 ${
                  tried && needPhoto ? 'border-danger' : 'border-line'
                }`}
              >
                <FiCamera className="text-xl text-muted" aria-hidden />
                <span className="font-medium">{photoBusy ? t('receipt.photoLoading') : t('receipt.addPhoto')}</span>
                <span className="text-xs text-muted">{t('receipt.photoHint')}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    void pick(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            )}
            {tried && needPhoto && <span className="text-[13px] text-danger">{t('receipt.photoRequired')}</span>}
          </div>
        )}
        <Input
          label={t('payments.note')}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={120}
          placeholder={t('payments.notePh')}
        />
      </div>
    </Modal>
  );
}
