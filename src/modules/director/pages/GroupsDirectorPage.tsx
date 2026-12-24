import { useState } from 'react';
import { generatePath, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiCalendar, FiMapPin, FiPlus, FiSearch } from 'react-icons/fi';
import type { GroupFormat } from '@/core/types/models';
import { GroupFormatBadge } from '@/shared/components/groups/GroupFormatBadge';
import { PATHS } from '@/core/config/paths';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Loader,
  PageHeader,
  ProgressBar,
  Tabs,
} from '@/shared/ui';
import { useDirectorGroups } from '../api/directorApi';
import { CreateGroupModal } from '../components/CreateGroupModal';

export default function GroupsDirectorPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | GroupFormat>('all');
  const { data: all, isLoading, isError, refetch } = useDirectorGroups(search);
  const data = all && (filter === 'all' ? all : all.filter((g) => g.format === filter));
  const count = (f: GroupFormat) => (all ?? []).filter((g) => g.format === f).length;

  return (
    <>
      <PageHeader
        title={t('pages.director.groups')}
        description={t('groups.description')}
        actions={
          <Button leftIcon={<FiPlus />} onClick={() => setOpen(true)}>
            {t('groups.create')}
          </Button>
        }
      />
      <Input
        aria-label={t('common.search')}
        placeholder={t('groups.search')}
        leftIcon={<FiSearch />}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-3 sm:mb-4 sm:w-80"
      />
      <Tabs<'all' | GroupFormat>
        className="mb-3 sm:mb-5"
        value={filter}
        onChange={setFilter}
        tabs={[
          { value: 'all', label: t('common.all'), count: all?.length },
          { value: 'online', label: t('groups.format.online'), count: count('online') },
          { value: 'offline', label: t('groups.format.offline'), count: count('offline') },
        ]}
      />
      {isLoading ? (
        <Loader />
      ) : isError || !data ? (
        <ErrorState onRetry={refetch} />
      ) : data.length === 0 ? (
        <Card>
          <EmptyState title={t('common.nothingFound')} />
        </Card>
      ) : (
        <div className="grid gap-2 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((g) => {
            const fill = Math.round((g.studentsCount / g.capacity) * 100);
            return (
              <Link
                key={g.id}
                to={generatePath(PATHS.director.group, { groupId: g.id })}
                className="group"
              >
                <Card className="flex h-full flex-col gap-3 p-4 transition-colors group-hover:border-brand/50 sm:gap-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="h-display text-xl">{g.name}</h3>
                        <GroupFormatBadge format={g.format} />
                      </div>
                      <p className="text-sm text-muted">{g.trackTitle}</p>
                    </div>
                    <Badge tone={fill >= 90 ? 'amber' : 'green'}>
                      {g.studentsCount}/{g.capacity}
                    </Badge>
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="flex items-center gap-2 text-sm">
                      <FiCalendar className="text-muted" /> {g.schedule}
                    </p>
                    {g.room && (
                      <p className="flex items-center gap-2 text-sm">
                        <FiMapPin className="text-muted" /> {g.room}
                      </p>
                    )}
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between text-xs text-muted">
                      <span>{t('groups.avgProgress')}</span>
                      <span>{g.avgProgress}%</span>
                    </div>
                    <ProgressBar value={g.avgProgress} />
                  </div>
                  <div className="mt-auto flex items-center gap-2 border-t border-line pt-3 text-sm">
                    {g.mentorName ? (
                      <>
                        <Avatar name={g.mentorName} size={26} /> {g.mentorName}
                      </>
                    ) : (
                      <span className="text-muted">{t('groups.noMentor')}</span>
                    )}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      <CreateGroupModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
