import { generatePath, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiArrowRight, FiAward, FiBookOpen, FiTrendingUp } from 'react-icons/fi';
import { PATHS } from '@/core/config/paths';
import { LiveSessionCard } from '@/shared/components/LiveSessionCard';
import { useNow } from '@/shared/hooks/useNow';
import { nextSession } from '@/shared/lib/liveSession';
import { useAuthStore } from '@/core/auth/authStore';
import { Button, Card, ErrorState, Loader, Section, StatCard } from '@/shared/ui';
import { useModules, useMyLiveSessions, useProgress, useTrack } from '../hooks/useLearning';
import { LearningPath } from '../components/LearningPath';
import { LevelCard } from '../components/LevelCard';

export default function StudentDashboardPage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const progress = useProgress();
  // курс ученика — из прогресса (у каждого филиала свои курсы)
  const trackId = progress.data?.trackId ?? '';
  const modules = useModules(trackId);
  const track = useTrack(trackId);
  const live = useMyLiveSessions();
  const now = useNow();

  if (progress.isLoading) return <Loader />;
  if (progress.isError || !progress.data) return <ErrorState onRetry={() => progress.refetch()} />;

  const p = progress.data;
  const percent = Math.round((p.completedLessons / p.totalLessons) * 100);
  const firstName = user?.name.split(' ')[0] ?? '';
  const next = live.data ? nextSession(live.data, now) : null;

  return (
    <div className="flex flex-col gap-3 sm:gap-6">
      <h1 className="h-display text-xl sm:text-[26px]">{t('student.greeting', { name: firstName })}</h1>

      {/* Ближайший онлайн-урок с ментором */}
      {next && (
        <section aria-label={t('live.nextLesson')} className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">{t('live.nextLesson')}</h2>
            <Link to={PATHS.student.live} className="text-sm font-medium text-brand-strong hover:underline">{t('live.allSchedule')}</Link>
          </div>
          <LiveSessionCard session={next} />
        </section>
      )}

      {/* Продолжить обучение — главный блок */}
      {p.currentLesson && (
        <Card className="relative overflow-hidden !border-0 !bg-brand p-5 text-brand-ink sm:p-8">
          <span aria-hidden className="absolute -right-10 -top-10 h-48 w-48 rounded-full border-[28px] border-white/10" />
          <p className="text-sm opacity-80">{t('student.continueLabel', { module: p.currentLesson.moduleTitle })}</p>
          <p className="h-display mt-1 line-clamp-2 break-words text-xl leading-tight sm:line-clamp-none sm:text-[34px]">{p.currentLesson.title}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 sm:mt-6 sm:gap-4">
            <Link to={generatePath(PATHS.student.lesson, { lessonId: p.currentLesson.id })}>
              <Button size="lg" className="bg-white !text-brand-strong hover:bg-white/90" rightIcon={<FiArrowRight />} tabIndex={-1}>
                {t('student.continue')}
              </Button>
            </Link>
            <span className="text-sm opacity-80">{t('student.trackProgress', { percent })}</span>
          </div>
        </Card>
      )}

      {/* на телефоне: уровень на всю ширину, ниже три плитки в один ряд */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <div className="col-span-3 sm:col-span-1">
          <LevelCard progress={p} />
        </div>
        <StatCard dense label={t('student.lessonsDone')} to={PATHS.student.tracks} value={`${p.completedLessons}/${p.totalLessons}`} icon={<FiBookOpen />} />
        <StatCard dense label={t('student.streak')} value={t('common.days', { count: p.streakDays })} icon={<FiTrendingUp />} tone="amber" />
        <StatCard dense label={t('student.quizAverage')} to={PATHS.student.scores} value={`${p.quizAverage}%`} icon={<FiAward />} tone="info" />
      </div>

      {/* на телефоне вся дорожная карта — одной строкой-ссылкой (полная — на странице направления) */}
      {p.trackId && (
        <Link
          to={generatePath(PATHS.student.track, { trackId: p.trackId })}
          className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface px-4 py-3 sm:hidden"
        >
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold">{t('student.roadmap')}</span>
            <span className="block truncate text-[13px] text-muted">{track.data?.title}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand-strong">
            {t('common.openAll')} <FiArrowRight />
          </span>
        </Link>
      )}

      {p.trackId && (
        <div className="hidden sm:block">
        <Section
          title={t('student.roadmap')}
          description={track.data?.title}
          action={
            <Link to={generatePath(PATHS.student.track, { trackId: p.trackId })} className="text-sm font-medium text-brand-strong hover:underline">
              {t('common.openAll')}
            </Link>
          }
        >
          {modules.isLoading ? <Loader /> : modules.data && <LearningPath modules={modules.data} />}
        </Section>
        </div>
      )}
    </div>
  );
}
