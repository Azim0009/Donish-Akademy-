import { generatePath, Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiLock, FiMail, FiPhone, FiUnlock } from 'react-icons/fi';
import { PATHS } from '@/core/config/paths';
import { formatDate, formatDateTime, formatNumber, timeAgo } from '@/core/utils/format';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Loader,
  PageHeader,
  ProgressBar,
  Section,
  Switch,
  toast,
} from '@/shared/ui';
import { useDirectorUser, useLessonAccess, useToggleBlock, useUnlockLogin } from '../api/directorApi';
import { CURRENCY } from '@/shared/components/Doll';

export default function UserDetailDirectorPage() {
  const { t } = useTranslation();
  const { userId = '' } = useParams();
  const { data, isLoading, isError, refetch } = useDirectorUser(userId);
  const toggle = useToggleBlock();
  const unlock = useUnlockLogin();
  const lessonAccess = useLessonAccess();

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;
  const u = data.user;
  const isStudent = u.role === 'student';
  const isMentor = u.role === 'mentor' || (u.roles ?? []).includes('mentor');

  return (
    <>
      <PageHeader
        back={{
          to: isStudent ? PATHS.director.students : PATHS.director.mentors,
          label: isStudent ? t('pages.director.students') : t('pages.director.mentors'),
        }}
        title={t('pages.director.user')}
      />
      <div className="grid gap-3 sm:gap-6 xl:grid-cols-[340px_1fr]">
        <Card className="flex flex-col items-center p-4 text-center sm:p-6">
          <Avatar name={u.name} size={80} />
          <h2 className="h-display mt-3 text-xl sm:mt-4">{u.name}</h2>
          <div className="mt-2 flex gap-2">
            <Badge tone={isStudent ? 'gray' : 'blue'}>{t(`roles.${u.role}`)}</Badge>
            {u.isBlocked ? (
              <Badge tone="red">{t('users.blocked')}</Badge>
            ) : (
              <Badge tone="green" dot>
                {t('users.active')}
              </Badge>
            )}
          </div>
          {u.loginLockedUntil && (
            <div className="mt-4 w-full rounded-ctl bg-amber-soft p-3 text-left text-sm">
              <p className="font-medium text-amber">
                {t('users.loginLocked', { time: formatDateTime(u.loginLockedUntil) })}
              </p>
              <p className="mt-0.5 text-xs text-muted">{t('users.loginLockedHint')}</p>
              <Button
                size="sm"
                variant="secondary"
                className="mt-3"
                leftIcon={<FiUnlock />}
                loading={unlock.isPending}
                onClick={() =>
                  unlock.mutate(u.id, { onSuccess: (r) => toast(t('users.unlockedLoginToast', { name: r.name })) })
                }
              >
                {t('users.unlockLogin')}
              </Button>
            </div>
          )}
          <ul className="mt-4 flex w-full flex-col gap-2 border-t border-line pt-4 text-left text-sm sm:mt-5 sm:gap-2.5 sm:pt-5">
            <li className="flex items-center gap-3">
              <FiMail className="text-muted" /> {u.email}
            </li>
            <li className="flex items-center gap-3">
              <FiPhone className="text-muted" /> {u.phone}
            </li>
          </ul>
          <dl className="mt-4 grid w-full grid-cols-2 gap-2 text-left text-sm">
            <dt className="text-muted">{t('users.registered')}</dt>
            <dd>{formatDate(u.createdAt)}</dd>
            <dt className="text-muted">{t('common.lastActive')}</dt>
            <dd>{timeAgo(u.lastActiveAt)}</dd>
          </dl>
          {isMentor && (
            <div className="mt-5 w-full border-t border-line pt-4 text-left">
              <Switch
                checked={!!u.canCreateLessons}
                label={t('users.lessonAccess')}
                description={t('users.lessonAccessHint')}
                onChange={(enabled) =>
                  lessonAccess.mutate(
                    { id: u.id, enabled },
                    {
                      onSuccess: (r) =>
                        toast(
                          t(r.canCreateLessons ? 'users.lessonAccessOn' : 'users.lessonAccessOff', { name: r.name }),
                          'success',
                        ),
                    },
                  )
                }
              />
            </div>
          )}
          <Button
            variant={u.isBlocked ? 'soft' : 'secondary'}
            className="mt-4 w-full sm:mt-6"
            leftIcon={u.isBlocked ? <FiUnlock /> : <FiLock />}
            loading={toggle.isPending}
            onClick={() =>
              toggle.mutate(u.id, {
                onSuccess: (r) =>
                  toast(
                    r.isBlocked
                      ? t('users.blockedToast', { name: r.name })
                      : t('users.unblockedToast', { name: r.name }),
                  ),
              })
            }
          >
            {u.isBlocked ? t('users.unblock') : t('users.block')}
          </Button>
        </Card>

        <div className="flex flex-col gap-3 sm:gap-6">
          {isStudent && (
            <Section title={t('users.learning')}>
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                <div>
                  <p className="text-xs text-muted">{t('users.progress')}</p>
                  <p className="h-display mt-1 text-xl sm:text-2xl">{u.progress}%</p>
                  <ProgressBar value={u.progress} className="mt-2" />
                </div>
                <div>
                  <p className="text-xs text-muted">{CURRENCY}</p>
                  <p className="h-display mt-1 text-xl sm:text-2xl">{formatNumber(u.xp)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">{t('users.group')}</p>
                  <p className="h-display mt-1 truncate text-xl sm:text-2xl">{u.groupName ?? '—'}</p>
                </div>
              </div>
            </Section>
          )}
          <Section title={isStudent ? t('users.group') : t('branch.groups')}>
            {data.groups.length ? (
              <ul className="divide-y divide-line">
                {data.groups.map((g) => (
                  <li key={g.id}>
                    <Link
                      to={generatePath(PATHS.director.group, { groupId: g.id })}
                      className="flex items-center justify-between gap-3 py-3 hover:text-brand-strong"
                    >
                      <span>
                        <span className="block font-medium">{g.name}</span>
                        <span className="block text-xs text-muted">{g.schedule}</span>
                      </span>
                      <span className="text-sm text-muted">
                        {t('groups.studentsOf', { count: g.studentsCount, capacity: g.capacity })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title={t('users.noGroup')} />
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
