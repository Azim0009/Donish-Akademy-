import { useTranslation } from 'react-i18next';
import type { PartnerCourse, PartnerCourseStatus } from '@/core/types/models';
import { Badge } from '@/shared/ui';

const TONE = { draft: 'gray', pending: 'blue', returned: 'amber', published: 'green' } as const;

export function CourseStatusBadge({ status }: { status: PartnerCourseStatus }) {
  const { t } = useTranslation();
  return <Badge tone={TONE[status]}>{t(`partner.course.status.${status}`)}</Badge>;
}

/** Подсказка: курс на проверке или вернули с комментарием */
export function CourseReviewNote({ course, className = '' }: { course: PartnerCourse; className?: string }) {
  const { t } = useTranslation();
  if (course.status === 'pending')
    return (
      <p className={`rounded-ctl bg-info-soft px-3 py-2 text-sm text-info ${className}`}>
        {t('partner.course.pendingNote')}
      </p>
    );
  if (course.status === 'returned')
    return (
      <p className={`rounded-ctl bg-amber-soft px-3 py-2 text-sm text-amber ${className}`}>
        <b>{t('partner.course.returnedNote')}:</b> {course.reviewComment}
      </p>
    );
  return null;
}
