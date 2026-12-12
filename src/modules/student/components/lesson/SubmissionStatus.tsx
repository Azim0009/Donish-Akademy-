import { useTranslation } from 'react-i18next';
import type { MySubmission } from '@/core/types/models';
import { Badge } from '@/shared/ui';

const TONE = { pending: 'amber', passed: 'green', failed: 'red' } as const;

export function SubmissionBadge({ submission }: { submission?: MySubmission | null }) {
  const { t } = useTranslation();
  if (!submission) return null;
  return (
    <Badge tone={TONE[submission.status]} dot>
      {t(`submission.${submission.status}`)}
    </Badge>
  );
}

/** Статус домашки ученика и комментарий ментора */
export function SubmissionNote({ submission }: { submission?: MySubmission | null }) {
  const { t } = useTranslation();
  if (!submission) return null;
  const text =
    submission.status === 'pending'
      ? t('submission.waitReview')
      : submission.status === 'passed'
        ? t('submission.done')
        : t('submission.fixAndResend');
  return (
    <div className="flex flex-col gap-2 rounded-card bg-sunken p-4 text-sm">
      <div className="flex items-center gap-2">
        <SubmissionBadge submission={submission} />
        <span className="text-muted">{text}</span>
      </div>
      {submission.feedback && (
        <p>
          <span className="font-semibold">{t('submission.feedback')}: </span>
          {submission.feedback}
        </p>
      )}
    </div>
  );
}
