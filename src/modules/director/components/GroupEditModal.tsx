import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import type { Group } from '@/core/types/models';
import { Button, Input, Modal, Select, toast } from '@/shared/ui';
import { useDirectorUsers, useUpdateGroup } from '../api/directorApi';

/** Название и ментор группы. Курс не меняется — прогресс учеников привязан к урокам курса */
export function GroupEditModal({ group, onClose }: { group: Group; onClose: () => void }) {
  const { t } = useTranslation();
  const mentors = useDirectorUsers({ role: 'mentor' });
  const save = useUpdateGroup(group.id);
  const [name, setName] = useState(group.name);
  const [mentorId, setMentorId] = useState(group.mentorId ?? '');
  const [errors, setErrors] = useState<{ name?: string; mentorId?: string }>({});

  const submit = () => {
    const e = {
      name: name.trim().length < 2 ? t('validation.min2') : undefined,
      mentorId: mentorId ? undefined : t('validation.required'),
    };
    setErrors(e);
    if (e.name || e.mentorId) return;
    save.mutate(
      { name: name.trim(), mentorId },
      {
        onSuccess: () => {
          toast(t('groups.saved'), 'success');
          onClose();
        },
        onError: (err) => toast(getApiErrorMessage(err), 'error'),
      },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t('groups.edit')}
      description={t('groups.groupName', { name: group.name })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submit} loading={save.isPending}>
            {t('common.saveChanges')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          label={t('groups.name')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
        <Select
          label={t('groups.mentor')}
          placeholder={t('common.choose')}
          value={mentorId}
          onChange={(e) => setMentorId(e.target.value)}
          error={errors.mentorId}
          options={(mentors.data ?? []).map((m) => ({
            value: m.id,
            label: `${m.name} · ${t('groups.groupsCount', { count: m.groupsCount })}`,
          }))}
        />
        <p className="text-[13px] text-muted">{t('groups.courseLocked', { course: group.trackTitle })}</p>
      </div>
    </Modal>
  );
}
