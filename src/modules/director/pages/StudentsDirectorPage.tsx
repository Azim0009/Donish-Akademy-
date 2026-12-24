import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiSearch, FiUserPlus } from 'react-icons/fi';
import { Button, Card, ErrorState, Input, Loader, PageHeader, Pager, Select } from '@/shared/ui';
import { useDirectorGroups, useDirectorUsersPage } from '../api/directorApi';
import { UsersTable } from '../components/UsersTable';
import { AddUserModal } from '../components/AddUserModal';

export default function StudentsDirectorPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [groupId, setGroupId] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  // по 50 учеников на страницу — поиск и фильтр по группе делает сервер
  const { data, isLoading, isError, refetch } = useDirectorUsersPage({
    role: 'student',
    search,
    groupId,
    page,
  });
  const groups = useDirectorGroups();

  return (
    <>
      <PageHeader
        title={t('pages.director.students')}
        description={t('users.studentsDescription')}
        actions={
          <Button leftIcon={<FiUserPlus />} onClick={() => setOpen(true)}>
            {t('users.addStudent')}
          </Button>
        }
      />
      <Card className="p-4 sm:p-5">
        <div className="mb-3 grid gap-2 sm:mb-4 sm:gap-3 sm:grid-cols-[1fr_220px] lg:w-[560px]">
          <Input
            aria-label={t('common.search')}
            placeholder={t('users.search')}
            leftIcon={<FiSearch />}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <Select
            aria-label={t('users.group')}
            value={groupId}
            onChange={(e) => {
              setGroupId(e.target.value);
              setPage(1);
            }}
            placeholder={t('users.allGroups')}
            options={(groups.data ?? []).map((g) => ({ value: g.id, label: g.name }))}
          />
        </div>
        {isLoading ? (
          <Loader />
        ) : isError || !data ? (
          <ErrorState onRetry={refetch} />
        ) : (
          <>
            <p className="mb-2 text-xs text-muted">{t('common.found', { count: data.total })}</p>
            <UsersTable rows={data.rows} role="student" />
            <Pager page={page} pages={Math.max(1, Math.ceil(data.total / data.pageSize))} onPage={setPage} />
          </>
        )}
      </Card>
      <AddUserModal open={open} onClose={() => setOpen(false)} role="student" />
    </>
  );
}
