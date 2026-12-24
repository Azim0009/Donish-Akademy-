import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCheck, FiCornerUpLeft, FiEye } from 'react-icons/fi';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import { LessonBody, ReturnModal } from '@/shared/components/review/ReviewParts';
import { PartnerReviewList } from '@/modules/partner/components/PartnerReviewList';
import { usePartnerReviewQueue } from '@/modules/partner/api/partnerReviewApi';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Loader,
  Modal,
  PageHeader,
  Section,
  toast,
} from '@/shared/ui';
import {
  useApproveModule,
  useReturnModule,
  useReviewLesson,
  useReviewQueue,
  type ReviewModule,
} from '../api/directorApi';

/**
 * Проверка уроков ментора. Директор открывает урок, смотрит и принимает весь модуль (месяц)
 * или возвращает с комментарием. До «Принято» ученики нового не видят.
 */
export default function ReviewDirectorPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError, error, refetch } = useReviewQueue();
  const partners = usePartnerReviewQueue();
  const approve = useApproveModule();
  const back = useReturnModule();
  const [viewing, setViewing] = useState<string | null>(null);
  const [returning, setReturning] = useState<ReviewModule | null>(null);

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} error={error} />;
  const fail = (e: unknown) => toast(getApiErrorMessage(e), 'error');

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:gap-6">
      <PageHeader title={t('pages.director.review')} description={t('review.description')} />
      {partners.data && partners.data.length > 0 && (
        <Section title={t('partnerReview.title')}>
          <PartnerReviewList items={partners.data} />
        </Section>
      )}
      {data.length === 0 ? (
        partners.data?.length ? null : (
        <Card className="p-4 sm:p-6">
          <EmptyState icon={<FiCheck />} title={t('review.empty')} />
        </Card>
        )
      ) : (
        data.map((track) => (
          <Section key={track.id} title={track.title}>
            <div className="flex flex-col gap-4">
              {track.modules.map((m) => (
                <Card key={m.id} className="p-4">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{m.title}</p>
                    {m.kind === 'draft' && (
                      <Badge tone="blue">{t('review.newModule', { name: m.authorName })}</Badge>
                    )}
                  </div>
                  <ul className="mb-4 divide-y divide-line rounded-ctl border border-line">
                    {m.items.length === 0 && (
                      <li className="px-3 py-2 text-sm text-muted">{t('review.moduleOnly')}</li>
                    )}
                    {m.items.map((i) => (
                      <li key={i.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                        <Badge tone={i.kind === 'new' ? 'green' : 'amber'}>{t(`review.kind.${i.kind}`)}</Badge>
                        <span className="min-w-0 flex-1 truncate">{i.title}</span>
                        <span className="hidden text-xs text-muted sm:inline">{i.authorName}</span>
                        <Button size="sm" variant="secondary" leftIcon={<FiEye />} aria-label={t('review.open')} onClick={() => setViewing(i.id)}>
                          <span className="hidden sm:inline">{t('review.open')}</span>
                        </Button>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      className="w-full sm:w-auto"
                      leftIcon={<FiCheck />}
                      loading={approve.isPending}
                      onClick={() =>
                        approve.mutate(m.id, {
                          onSuccess: () => toast(t('review.approved', { name: m.title }), 'success'),
                          onError: fail,
                        })
                      }
                    >
                      {t('review.approve', { name: m.title })}
                    </Button>
                    <Button className="w-full sm:w-auto" variant="secondary" leftIcon={<FiCornerUpLeft />} onClick={() => setReturning(m)}>
                      {t('review.return')}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </Section>
        ))
      )}
      {viewing && <LessonPreview id={viewing} onClose={() => setViewing(null)} />}
      {returning && (
        <ReturnModal
          title={returning.title}
          saving={back.isPending}
          onClose={() => setReturning(null)}
          onSave={(comment) =>
            back.mutate(
              { moduleId: returning.id, comment },
              {
                onSuccess: () => {
                  toast(t('review.returned', { name: returning.title }));
                  setReturning(null);
                },
                onError: fail,
              },
            )
          }
        />
      )}
    </div>
  );
}

/** Урок на проверке. Для правки — две вкладки: «Новая версия» и «Сейчас у учеников» */
function LessonPreview({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useTranslation();
  const { data, isLoading } = useReviewLesson(id);
  const [showCurrent, setShowCurrent] = useState(false);
  const lesson = showCurrent && data?.current ? data.current : data?.draft;
  return (
    <Modal open onClose={onClose} size="lg" title={lesson?.title ?? t('common.loading')}>
      {isLoading || !lesson ? (
        <Loader />
      ) : (
        <div className="flex flex-col gap-4">
          {data?.current && (
            <div className="inline-flex gap-1 self-start rounded-ctl bg-sunken p-1 text-[13px]">
              {[false, true].map((cur) => (
                <button
                  key={String(cur)}
                  onClick={() => setShowCurrent(cur)}
                  className={`rounded-[8px] px-3 py-1.5 ${showCurrent === cur ? 'bg-surface shadow-sm' : 'text-muted'}`}
                >
                  {t(cur ? 'review.current' : 'review.newVersion')}
                </button>
              ))}
            </div>
          )}
          <LessonBody lesson={lesson} />
        </div>
      )}
    </Modal>
  );
}
