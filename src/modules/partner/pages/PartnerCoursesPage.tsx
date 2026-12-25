import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiBookOpen, FiClock, FiEdit2, FiEyeOff, FiLayers, FiPlus, FiSend, FiTrash2 } from 'react-icons/fi';
import { generatePath, Link } from 'react-router-dom';
import { PATHS } from '@/core/config/paths';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import type { PartnerCourse } from '@/core/types/models';
import { GroupFormatBadge } from '@/shared/components/groups/GroupFormatBadge';
import { formatTjs } from '@/shared/lib/partners';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Loader,
  PageHeader,
  toast,
} from '@/shared/ui';
import { useDeleteCourse, usePartnerCourses, useSetCourseStatus, useSubmitCourse } from '../api/partnerApi';
import { CourseStatusBadge, CourseReviewNote } from '../components/CourseStatus';
import { CourseFormModal } from '../components/CourseFormModal';

/** Курсы партнёра: черновик → на проверке → принят (опубликован) или вернули с комментарием */
export default function PartnerCoursesPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError, error, refetch } = usePartnerCourses();
  const setStatus = useSetCourseStatus();
  const submit = useSubmitCourse();
  const remove = useDeleteCourse();
  const [edit, setEdit] = useState<PartnerCourse | null | 'new'>(null);

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} error={error} />;

  const unpublish = (c: PartnerCourse) =>
    setStatus.mutate(
      { id: c.id, status: 'draft' },
      { onSuccess: () => toast(t('partner.course.unpublished'), 'success') },
    );
  const send = (c: PartnerCourse) =>
    submit.mutate(c.id, {
      onSuccess: () => toast(t('partner.course.sent'), 'success'),
      onError: (e) => toast(getApiErrorMessage(e), 'error'),
    });
  const del = (c: PartnerCourse) =>
    remove.mutate(c.id, {
      onSuccess: () => toast(t('partner.course.deleted'), 'success'),
      onError: (e) => toast(getApiErrorMessage(e)),
    });

  return (
    <>
      <PageHeader
        title={t('pages.partner.courses')}
        description={t('partner.coursesHint')}
        actions={
          <Button leftIcon={<FiPlus />} onClick={() => setEdit('new')}>
            {t('partner.course.new')}
          </Button>
        }
      />
      {data.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FiBookOpen />}
            title={t('partner.noCourses')}
            description={t('partner.noCoursesHint')}
          />
        </Card>
      ) : (
        <div className="grid gap-2 sm:gap-4 md:grid-cols-2">
          {data.map((c) => (
            <Card key={c.id} className="flex flex-col gap-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <CourseStatusBadge status={c.status} />
                <GroupFormatBadge format={c.format} />
                <Badge>{t(`partner.level.${c.level}`)}</Badge>
              </div>
              <div>
                <Link
                  to={generatePath(PATHS.partner.course, { courseId: c.id })}
                  className="h-display text-lg leading-tight hover:text-brand-strong"
                >
                  {c.title}
                </Link>
                <p className="mt-1 line-clamp-2 text-sm text-muted">{c.description}</p>
              </div>
              <CourseReviewNote course={c} />
              <dl className="grid grid-cols-3 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-muted">{t('partner.course.priceShort')}</dt>
                  <dd className="font-medium">{formatTjs(c.priceMonthly)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">{t('partner.course.durationShort')}</dt>
                  <dd className="font-medium">
                    {t('partner.course.months', { count: c.durationMonths })} · {c.lessonsCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">{t('partner.enrolled')}</dt>
                  <dd className="font-medium">{c.studentsCount}</dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-3">
                {c.status === 'published' ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<FiEyeOff />}
                    onClick={() => unpublish(c)}
                    disabled={setStatus.isPending}
                  >
                    {t('partner.course.unpublish')}
                  </Button>
                ) : c.status === 'pending' ? (
                  <Button size="sm" variant="secondary" leftIcon={<FiClock />} disabled>
                    {t('partner.course.status.pending')}
                  </Button>
                ) : (
                  <Button size="sm" leftIcon={<FiSend />} onClick={() => send(c)} loading={submit.isPending}>
                    {t('partner.course.submit')}
                  </Button>
                )}
                <Link
                  to={generatePath(PATHS.partner.course, { courseId: c.id })}
                  className="inline-flex"
                >
                  <Button size="sm" variant="secondary" leftIcon={<FiLayers />} tabIndex={-1}>
                    {t('partner.builder.open')}
                  </Button>
                </Link>
                <Button size="sm" variant="ghost" leftIcon={<FiEdit2 />} onClick={() => setEdit(c)}>
                  {t('common.edit')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  leftIcon={<FiTrash2 />}
                  onClick={() => del(c)}
                  disabled={remove.isPending}
                  className="ml-auto text-danger"
                >
                  {t('common.delete')}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {edit && (
        <CourseFormModal course={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />
      )}
    </>
  );
}
