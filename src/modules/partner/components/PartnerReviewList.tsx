import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCheck, FiCornerUpLeft, FiEye } from 'react-icons/fi';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import { LessonBody, ReturnModal } from '@/shared/components/review/ReviewParts';
import { Badge, Button, Card, Loader, Modal, toast } from '@/shared/ui';
import {
  useApprovePartnerCourse,
  usePartnerReviewLesson,
  useReturnPartnerCourse,
  type PartnerReviewItem,
} from '../api/partnerReviewApi';

/** Курсы партнёров на проверке: весь курс целиком — «Принято» или «Вернуть» */
export function PartnerReviewList({ items }: { items: PartnerReviewItem[] }) {
  const { t } = useTranslation();
  const approve = useApprovePartnerCourse();
  const back = useReturnPartnerCourse();
  const [viewing, setViewing] = useState<string | null>(null);
  const [returning, setReturning] = useState<PartnerReviewItem | null>(null);
  const fail = (e: unknown) => toast(getApiErrorMessage(e), 'error');

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {items.map(({ course, partnerName, modules }) => (
        <Card key={course.id} className="p-4">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <p className="font-semibold">{course.title}</p>
            <Badge tone="blue">{t('partnerReview.by', { name: partnerName })}</Badge>
          </div>
          <div className="mb-4 flex flex-col gap-3">
            {modules.map((m) => (
              <div key={m.id}>
                <p className="mb-1 text-sm font-medium">{m.title}</p>
                <ul className="divide-y divide-line rounded-ctl border border-line">
                  {m.lessons.length === 0 && (
                    <li className="px-3 py-2 text-sm text-muted">{t('partnerReview.noLessons')}</li>
                  )}
                  {m.lessons.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1 truncate">{l.title}</span>
                      <Button size="sm" variant="secondary" leftIcon={<FiEye />} onClick={() => setViewing(l.id)} className="shrink-0">
                        {t('review.open')}
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap [&>button]:w-full sm:[&>button]:w-auto">
            <Button
              leftIcon={<FiCheck />}
              loading={approve.isPending}
              onClick={() =>
                approve.mutate(course.id, {
                  onSuccess: () => toast(t('partnerReview.approved', { name: course.title }), 'success'),
                  onError: fail,
                })
              }
            >
              {t('review.approve', { name: course.title })}
            </Button>
            <Button
              variant="secondary"
              leftIcon={<FiCornerUpLeft />}
              onClick={() => setReturning({ course, partnerName, modules })}
            >
              {t('review.return')}
            </Button>
          </div>
        </Card>
      ))}
      {viewing && <PartnerLessonPreview id={viewing} onClose={() => setViewing(null)} />}
      {returning && (
        <ReturnModal
          title={returning.course.title}
          saving={back.isPending}
          onClose={() => setReturning(null)}
          onSave={(comment) =>
            back.mutate(
              { id: returning.course.id, comment },
              {
                onSuccess: () => {
                  toast(t('partnerReview.returned', { name: returning.course.title }));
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

function PartnerLessonPreview({ id, onClose }: { id: string; onClose: () => void }) {
  const { t } = useTranslation();
  const { data, isLoading } = usePartnerReviewLesson(id);
  return (
    <Modal open onClose={onClose} size="lg" title={data?.title ?? t('common.loading')}>
      {isLoading || !data ? (
        <Loader />
      ) : (
        <div className="flex flex-col gap-4">
          <LessonBody lesson={data} />
        </div>
      )}
    </Modal>
  );
}
