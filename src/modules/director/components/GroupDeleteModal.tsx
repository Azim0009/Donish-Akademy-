import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import type { Group } from '@/core/types/models';
import { Button, Modal, Textarea, toast } from '@/shared/ui';
import { useRequestGroupDelete } from '../api/directorApi';

/** Удалить группу можно только с разрешения SuperAdmin и только без учеников */
export function GroupDeleteModal({ group, onClose }: { group: Group; onClose: () => void }) {
  const { t } = useTranslation();
  const send = useRequestGroupDelete(group.id);
  const [comment, setComment] = useState('');

  const submit = () =>
    send.mutate(
      { comment: comment.trim() },
      {
        onSuccess: () => {
          toast(t('groups.deleteSent'), 'success');
          onClose();
        },
        // например «В группе есть ученики…»
        onError: (e) => toast(getApiErrorMessage(e), 'error'),
      },
    );

  return (
    <Modal
      open
      onClose={onClose}
      title={t('groups.deleteTitle')}
      description={t('groups.groupName', { name: group.name })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="danger" onClick={submit} loading={send.isPending}>
            {t('groups.deleteSend')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm">{t('groups.deleteHint')}</p>
        <Textarea
          label={t('groups.deleteReason')}
          rows={3}
          maxLength={500}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>
    </Modal>
  );
}
