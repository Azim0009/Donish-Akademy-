import { useState } from 'react';
import { generatePath, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { FiAward, FiLock } from 'react-icons/fi';
import { PATHS } from '@/core/config/paths';
import { useAuthStore } from '@/core/auth/authStore';
import { formatDate, formatNumber } from '@/core/utils/format';
import { Avatar, Button, Card, ErrorState, Loader, ProgressBar, Section, Tabs } from '@/shared/ui';
import { useModules, useProgress, useTrack } from '../hooks/useLearning';
import { ActivityCalendar } from '../components/ActivityCalendar';
import { LevelCard } from '../components/LevelCard';
import { CURRENCY } from '@/shared/components/Doll';

// Бейджи — этап V1, сейчас показываем как цели
const badges = ['Frontend', 'React', 'Backend', 'Fullstack + AI'];

export default function ProfilePage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const progress = useProgress();
  const modules = useModules(progress.data?.trackId ?? '');
  const track = useTrack(progress.data?.trackId ?? '');
  const [tab, setTab] = useState<'progress' | 'activity' | 'badges'>('progress');

  if (progress.isLoading) return <Loader />;
  if (progress.isError || !progress.data || !user) return <ErrorState onRetry={() => progress.refetch()} />;
  const p = progress.data;
  const doneModules = modules.data?.filter((m) => m.status === 'completed').length ?? 0;

  return (
    // на телефоне: профиль и 4 показателя всегда на виду, ниже вкладки «Прогресс / Активность / Бейджи»
    <div className="flex flex-col gap-3 xl:grid xl:grid-cols-[340px_1fr] xl:gap-6">
      <div className="contents xl:flex xl:flex-col xl:gap-4">
        <Card className="order-1 flex items-center gap-3 p-4 text-left xl:order-none xl:flex-col xl:p-6 xl:text-center">
          <span className="xl:hidden">
            <Avatar name={user.name} src={user.avatarUrl} size={56} />
          </span>
          <span className="hidden xl:block">
            <Avatar name={user.name} src={user.avatarUrl} size={88} />
          </span>
          <div className="min-w-0 flex-1 xl:flex-none">
            <h1 className="h-display truncate text-base xl:mt-4 xl:text-xl">{user.name}</h1>
            <p className="truncate text-sm text-muted">{user.email}</p>
            <p className="text-xs text-muted xl:mt-1">{t('profile.since', { date: formatDate(user.createdAt) })}</p>
          </div>
          <Link to={PATHS.student.settings} className="shrink-0 xl:mt-4 xl:w-full">
            <Button variant="secondary" size="sm" className="xl:w-full" tabIndex={-1}>{t('profile.edit')}</Button>
          </Link>
        </Card>
        <div className={clsx('order-4 flex-col gap-3 xl:order-none xl:flex xl:gap-4', tab === 'progress' ? 'flex' : 'hidden')}>
          <LevelCard progress={p} />
          <Card className="p-4 sm:p-5">
            <p className="text-sm text-muted">{t('profile.currentTrack')}</p>
            <Link to={generatePath(PATHS.student.track, { trackId: p.trackId })} className="mt-1 block font-semibold hover:text-brand-strong">
              {track.data?.title}
            </Link>
            <ProgressBar value={Math.round((p.completedLessons / p.totalLessons) * 100)} className="mt-3" />
            <p className="mt-2 text-xs text-muted">{t('profile.modulesDone', { done: doneModules, total: modules.data?.length ?? 3 })}</p>
          </Card>
        </div>
      </div>

      <div className="contents xl:flex xl:flex-col xl:gap-6">
        <div className="order-2 grid grid-cols-4 gap-2 sm:gap-4 xl:order-none">
          {[
            [t('student.lessonsDone'), p.completedLessons],
            [t('student.streak'), t('common.days', { count: p.streakDays })],
            [t('student.quizAverage'), `${p.quizAverage}%`],
            [CURRENCY, formatNumber(p.xpEarned)],
          ].map(([label, value]) => (
            <Card key={String(label)} className="p-2.5 sm:p-4">
              <p className="line-clamp-2 text-[10px] leading-tight text-muted sm:text-xs">{label}</p>
              <p className="h-display mt-1 truncate text-sm sm:text-xl">{value}</p>
            </Card>
          ))}
        </div>

        <Tabs
          className="order-3 w-full xl:hidden [&>button]:flex-1 [&>button]:justify-center"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'progress', label: t('profile.tabProgress') },
            { value: 'activity', label: t('profile.activity') },
            { value: 'badges', label: t('profile.badges') },
          ]}
        />

        <div className={clsx('order-5 xl:order-none xl:block', tab === 'activity' ? 'block' : 'hidden')}>
          <Section title={t('profile.activity')} description={t('profile.activityHint')}>
            <ActivityCalendar days={p.activityCalendar} />
          </Section>
        </div>

        <div className={clsx('order-6 xl:order-none xl:block', tab === 'badges' ? 'block' : 'hidden')}>
          <Section title={t('profile.badges')} description={t('profile.badgesHint')}>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {badges.map((b, i) => {
                const earned = i === 0;
                return (
                  <div key={b} className={clsx('flex flex-col items-center gap-2 rounded-card border p-4 text-center', earned ? 'border-amber/40 bg-amber-soft' : 'border-dashed border-line')}>
                    <span className={clsx('flex h-12 w-12 items-center justify-center rounded-full text-xl', earned ? 'bg-amber text-white' : 'bg-sunken text-muted')}>
                      {earned ? <FiAward /> : <FiLock />}
                    </span>
                    <span className={clsx('text-sm font-medium', !earned && 'text-muted')}>{b}</span>
                  </div>
                );
              })}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
