import { useState } from 'react';
import { generatePath, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiEdit2, FiPlus, FiSend, FiTrash2 } from 'react-icons/fi';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import { PATHS } from '@/core/config/paths';
import { Button, Card, EmptyState, ErrorState, IconButton, Loader, PageHeader, Section, toast } from '@/shared/ui';
import {
  useAddDraftLesson,
  useAddDraftModule,
  useCourseBuilder,
  useDeleteDraftLesson,
  useDeleteDraftModule,
  useSubmitTrack,
  type BuilderLesson,
  type BuilderModule,
} from '../api/mentorApi';
import { AddItemModal } from '../components/course/AddItemModal';
import { ReviewBadge } from '../components/course/ReviewBadge';

/**
 * Курс своих групп. Ментор правит уроки, а с доступом от директора — добавляет модули и уроки.
 * Всё новое и изменённое ученики не видят, пока директор не примет.
 */
export default function MentorCoursePage() {
  const { t } = useTranslation();
  const { data, isLoading, isError, error, refetch } = useCourseBuilder();
  const addModule = useAddDraftModule();
  const addLesson = useAddDraftLesson();
  const delLesson = useDeleteDraftLesson();
  const delModule = useDeleteDraftModule();
  const submit = useSubmitTrack();
  const [adding, setAdding] = useState<null | { kind: 'module'; trackId: string } | { kind: 'lesson'; moduleId: string }>(null);

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} error={error} />;

  const fail = (e: unknown) => toast(getApiErrorMessage(e), 'error');
  const lessonLink = (l: BuilderLesson) =>
    l.kind === 'draft'
      ? generatePath(PATHS.mentor.draftEdit, { draftId: l.id })
      : generatePath(PATHS.mentor.lessonEdit, { lessonId: l.id });
  const moduleStatus = (m: BuilderModule) => (m.kind === 'draft' ? m.status : null);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:gap-6">
      <PageHeader title={t('pages.mentor.course')} description={t('mentorCourse.description')} />
      {data.length === 0 ? (
        <Card className="p-4 sm:p-6">
          <EmptyState title={t('mentorCourse.empty')} />
        </Card>
      ) : (
        data.map((track) => (
          <Section
            key={track.id}
            title={track.title}
            action={
              track.canCreate && (
              <Button
                size="sm"
                leftIcon={<FiSend />}
                disabled={track.toSend === 0}
                loading={submit.isPending}
                onClick={() =>
                  submit.mutate(track.id, {
                    onSuccess: (r) => toast(t('mentorCourse.sent', { count: r.sent }), 'success'),
                    onError: fail,
                  })
                }
              >
                {t('mentorCourse.submit', { count: track.toSend })}
              </Button>
              )
            }
          >
            {!track.canCreate && (
              <p className="mb-3 rounded-ctl bg-sunken px-3 py-2 text-[13px] text-muted">
                {t('mentorCourse.noAccess')}
              </p>
            )}
            {track.pending > 0 && (
              <p className="mb-3 rounded-ctl bg-info-soft px-3 py-2 text-[13px] text-info">
                {t('mentorCourse.pendingHint', { count: track.pending })}
              </p>
            )}
            <div className="flex flex-col gap-4">
              {track.modules.map((m) => (
                <div key={m.id}>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{m.title}</p>
                    {moduleStatus(m) && <ReviewBadge status={m.status} />}
                    {m.kind === 'draft' && m.status !== 'pending' && (
                      <IconButton
                        label={t('common.delete')}
                        onClick={() => delModule.mutate(m.id, { onError: fail })}
                      >
                        <FiTrash2 />
                      </IconButton>
                    )}
                    {track.canCreate && (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="ml-auto"
                        leftIcon={<FiPlus />}
                        onClick={() => setAdding({ kind: 'lesson', moduleId: m.id })}
                      >
                        {t('mentorCourse.addLesson')}
                      </Button>
                    )}
                  </div>
                  {m.kind === 'draft' && m.status === 'returned' && m.comment && (
                    <p className="mb-2 text-[13px] text-amber">
                      {t('mentorCourse.directorComment')}: {m.comment}
                    </p>
                  )}
                  <Card className="divide-y divide-line">
                    {m.lessons.length === 0 && (
                      <p className="px-4 py-3 text-sm text-muted">{t('mentorCourse.noLessons')}</p>
                    )}
                    {m.lessons.map((l) => (
                      <div key={l.id} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-sunken">
                        <span className="w-6 shrink-0 text-muted">{l.order}</span>
                        {track.canCreate ? (
                          <Link to={lessonLink(l)} className="min-w-0 flex-1 truncate hover:text-brand-strong">
                            {l.title}
                          </Link>
                        ) : (
                          <span className="min-w-0 flex-1 truncate">{l.title}</span>
                        )}
                        {(l.kind === 'draft' || l.hasChanges) && <ReviewBadge status={l.status} />}
                        {track.canCreate && l.kind === 'draft' && l.status !== 'pending' && (
                          <IconButton
                            label={t('common.delete')}
                            onClick={() => delLesson.mutate(l.id, { onError: fail })}
                          >
                            <FiTrash2 />
                          </IconButton>
                        )}
                        {track.canCreate && (
                          <Link to={lessonLink(l)} aria-label={t('common.edit')}>
                            <FiEdit2 className="shrink-0 text-muted" />
                          </Link>
                        )}
                      </div>
                    ))}
                  </Card>
                </div>
              ))}
              {track.canCreate && (
                <Button
                  variant="secondary"
                  leftIcon={<FiPlus />}
                  className="self-start"
                  onClick={() => setAdding({ kind: 'module', trackId: track.id })}
                >
                  {t('mentorCourse.addModule')}
                </Button>
              )}
            </div>
          </Section>
        ))
      )}
      {adding && (
        <AddItemModal
          title={t(adding.kind === 'module' ? 'mentorCourse.addModule' : 'mentorCourse.addLesson')}
          withDescription={adding.kind === 'module'}
          saving={addModule.isPending || addLesson.isPending}
          onClose={() => setAdding(null)}
          onSave={(v) => {
            const done = { onSuccess: () => setAdding(null), onError: fail };
            if (adding.kind === 'module') addModule.mutate({ trackId: adding.trackId, ...v }, done);
            else addLesson.mutate({ moduleId: adding.moduleId, title: v.title }, done);
          }}
        />
      )}
    </div>
  );
}
