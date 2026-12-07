import { generatePath, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiEdit2 } from 'react-icons/fi';
import { PATHS } from '@/core/config/paths';
import { Card, EmptyState, ErrorState, Loader, PageHeader, Section } from '@/shared/ui';
import { useCourseLessons, type CourseLesson } from '../api/mentorApi';

/** Курс своих групп: ментор открывает урок и добавляет материалы, задание, тест */
export default function MentorCoursePage() {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch } = useCourseLessons();

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;

  // курс → модуль → уроки (порядок уже как в курсе)
  const tracks = new Map<string, Map<string, CourseLesson[]>>();
  for (const l of data) {
    const modules = tracks.get(l.trackTitle) ?? new Map<string, CourseLesson[]>();
    modules.set(l.moduleTitle, [...(modules.get(l.moduleTitle) ?? []), l]);
    tracks.set(l.trackTitle, modules);
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader title={t('pages.mentor.course')} description={t('mentorCourse.description')} />
      {data.length === 0 ? (
        <Card className="p-6">
          <EmptyState title={t('mentorCourse.empty')} />
        </Card>
      ) : (
        [...tracks].map(([track, modules]) => (
          <Section key={track} title={track}>
            <div className="flex flex-col gap-4">
              {[...modules].map(([module, lessons]) => (
                <div key={module}>
                  <p className="mb-2 text-sm font-semibold">{module}</p>
                  <Card className="divide-y divide-line">
                    {lessons.map((l) => (
                      <Link
                        key={l.id}
                        to={generatePath(PATHS.mentor.lessonEdit, { lessonId: l.id })}
                        className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-sunken"
                      >
                        <span className="w-6 shrink-0 text-muted">{l.number}</span>
                        <span className="min-w-0 flex-1 truncate">{l.title}</span>
                        <FiEdit2 className="shrink-0 text-muted" aria-label={t('common.edit')} />
                      </Link>
                    ))}
                  </Card>
                </div>
              ))}
            </div>
          </Section>
        ))
      )}
    </div>
  );
}
