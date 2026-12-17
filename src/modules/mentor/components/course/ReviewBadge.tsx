import { useTranslation } from 'react-i18next';
import type { ReviewStatus } from '@/core/types/models';
import { Badge } from '@/shared/ui';

const TONE = { approved: 'green', draft: 'gray', pending: 'blue', returned: 'amber' } as const;

/** Состояние урока/модуля ментора: принят, черновик, на проверке, возвращён */
export function ReviewBadge({ status }: { status: ReviewStatus }) {
  const { t } = useTranslation();
  return <Badge tone={TONE[status]}>{t(`mentorCourse.status.${status}`)}</Badge>;
}

/** Плашка над редактором: что с правками и комментарий директора */
export function ReviewNote({ status, comment }: { status?: ReviewStatus | null; comment?: string }) {
  const { t } = useTranslation();
  if (!status || status === 'approved') return null;
  return (
    <div className="mx-auto mb-4 max-w-5xl rounded-ctl bg-sunken px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <ReviewBadge status={status} />
        <span className="text-muted">{t(`mentorCourse.note.${status}`)}</span>
      </div>
      {status === 'returned' && comment && (
        <p className="mt-2 text-amber">
          {t('mentorCourse.directorComment')}: {comment}
        </p>
      )}
    </div>
  );
}
