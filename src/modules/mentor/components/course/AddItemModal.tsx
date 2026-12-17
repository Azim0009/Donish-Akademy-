import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Modal } from '@/shared/ui';

/** Название нового модуля или урока */
export function AddItemModal({
  title,
  withDescription,
  saving,
  onSave,
  onClose,
}: {
  title: string;
  withDescription?: boolean;
  saving: boolean;
  onSave: (v: { title: string; description: string }) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tried, setTried] = useState(false);
  const error = tried && name.trim().length < 2 ? t('validation.required') : undefined;
  const submit = () => {
    setTried(true);
    if (name.trim().length < 2) return;
    onSave({ title: name.trim(), description: description.trim() });
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submit} loading={saving}>
            {t('common.add')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input label={t('mentorCourse.name')} value={name} onChange={(e) => setName(e.target.value)} error={error} autoFocus />
        {withDescription && (
          <Input
            label={t('mentorCourse.moduleDescription')}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        )}
      </div>
    </Modal>
  );
}
