import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiCalendar, FiEdit2, FiInfo, FiMapPin, FiTrash2, FiUserPlus, FiWifi } from 'react-icons/fi';
import { PATHS } from '@/core/config/paths';
import { formatDate } from '@/core/utils/format';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ErrorState,
  Loader,
  PageHeader,
  ProgressRing,
  Section,
} from '@/shared/ui';
import { useDirectorGroup } from '../api/directorApi';
import { UsersTable } from '../components/UsersTable';
import { AddUserModal } from '../components/AddUserModal';
import { GroupFormatModal } from '../components/GroupFormatModal';
import { GroupEditModal } from '../components/GroupEditModal';
import { GroupDeleteModal } from '../components/GroupDeleteModal';
import { GroupFormatBadge } from '@/shared/components/groups/GroupFormatBadge';

export default function GroupDetailDirectorPage() {
  const { t } = useTranslation();
  const { groupId = '' } = useParams();
  const { data, isLoading, isError, refetch } = useDirectorGroup(groupId);
  const [open, setOpen] = useState(false);
  const [formatOpen, setFormatOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;
  const g = data.group;

  return (
    <>
      <PageHeader
        back={{ to: PATHS.director.groups, label: t('pages.director.groups') }}
        title={t('groups.groupName', { name: g.name })}
        description={`${g.trackTitle} · ${t('groups.started', { date: formatDate(g.startDate) })}`}
        meta={
          <>
            <GroupFormatBadge format={g.format} />
            {g.deleteRequested && <Badge tone="red">{t('groups.deleteRequested')}</Badge>}
          </>
        }
        actions={
          <>
            <Button variant="secondary" leftIcon={<FiEdit2 />} onClick={() => setEditOpen(true)}>
              {t('groups.edit')}
            </Button>
            <Button
              variant="secondary"
              leftIcon={<FiTrash2 />}
              disabled={g.deleteRequested}
              onClick={() => setDeleteOpen(true)}
            >
              {t('groups.delete')}
            </Button>
            <Button leftIcon={<FiUserPlus />} onClick={() => setOpen(true)}>
              {t('users.addStudent')}
            </Button>
          </>
        }
      />
      <p className="mb-4 flex items-start gap-2 rounded-ctl bg-info-soft px-4 py-3 text-[13px] text-info">
        <FiInfo className="mt-0.5 shrink-0" />
        {t('groups.editRules')}
      </p>
      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center gap-4 p-5">
          {g.mentorName && <Avatar name={g.mentorName} size={44} />}
          <div>
            <p className="text-xs text-muted">{t('groups.mentor')}</p>
            <p className="font-medium">{g.mentorName ?? t('groups.noMentor')}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
            <FiCalendar />
          </span>
          <div>
            <p className="text-xs text-muted">{t('groups.schedule')}</p>
            <p className="font-medium">{g.schedule}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-4 p-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-strong">
            {g.format === 'online' ? <FiWifi /> : <FiMapPin />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">{t('groups.formatLabel')}</p>
            <p className="truncate font-medium">
              {g.format === 'online' ? t('groups.format.online') : g.room}
            </p>
          </div>
          <Button
            size="sm"
            variant="ghost"
            aria-label={t('groups.changeFormat')}
            onClick={() => setFormatOpen(true)}
          >
            <FiEdit2 />
          </Button>
        </Card>
        <Card className="flex items-center gap-4 p-5">
          <ProgressRing value={g.avgProgress} size={48} stroke={5} />
          <div>
            <p className="text-xs text-muted">{t('groups.avgProgress')}</p>
            <p className="font-medium">
              {t('groups.studentsOf', { count: g.studentsCount, capacity: g.capacity })}
            </p>
          </div>
        </Card>
      </div>
      <Section title={t('groups.members')}>
        <UsersTable rows={data.members} role="student" />
      </Section>
      {formatOpen && <GroupFormatModal group={g} onClose={() => setFormatOpen(false)} />}
      {editOpen && <GroupEditModal group={g} onClose={() => setEditOpen(false)} />}
      {deleteOpen && <GroupDeleteModal group={g} onClose={() => setDeleteOpen(false)} />}
      <AddUserModal open={open} onClose={() => setOpen(false)} role="student" groupId={g.id} />
    </>
  );
}
