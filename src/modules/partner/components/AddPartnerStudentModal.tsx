import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import { Button, Input, Modal, Select, toast } from '@/shared/ui';
import { useAddPartnerStudent, usePartnerCourses } from '../api/partnerApi';

const PHONE = /^\+?[\d\s()-]{9,20}$/;

/** Партнёр сам добавляет своего ученика на свой курс */
export function AddPartnerStudentModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const courses = usePartnerCourses();
  const add = useAddPartnerStudent();
  const [f, setF] = useState({ name: '', phone: '', courseId: '' });
  const [tried, setTried] = useState(false);

  const errors = {
    name: f.name.trim().length < 2 ? t('validation.required') : undefined,
    phone: !PHONE.test(f.phone.trim()) ? t('validation.phone') : undefined,
    courseId: !f.courseId ? t('partner.chooseCourse') : undefined,
  };
  const show = (k: keyof typeof errors) => (tried ? errors[k] : undefined);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((x) => ({ ...x, [k]: e.target.value }));
  const options = (courses.data ?? []).map((c) => ({ value: c.id, label: c.title }));

  const submit = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    add.mutate(
      { name: f.name.trim(), phone: f.phone.trim(), courseId: f.courseId },
      {
        onSuccess: () => {
          toast(t('partner.studentAdded', { name: f.name.trim() }), 'success');
          onClose();
        },
        onError: (e) => toast(getApiErrorMessage(e), 'error'),
      },
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={t('partner.addStudent')}
      description={t('partner.addStudentHint')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submit} loading={add.isPending} disabled={options.length === 0}>
            {t('partner.addStudent')}
          </Button>
        </>
      }
    >
      {courses.isSuccess && options.length === 0 ? (
        <p className="text-sm text-muted">{t('partner.noCoursesYet')}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <Input label={t('partner.studentName')} id="ps-name" value={f.name} onChange={set('name')} error={show('name')} />
          <Input
            label={t('partner.studentPhone')}
            id="ps-phone"
            type="tel"
            placeholder="+992 90 123 45 67"
            value={f.phone}
            onChange={set('phone')}
            error={show('phone')}
          />
          <Select
            label={t('partner.studentCourse')}
            value={f.courseId}
            onChange={set('courseId')}
            placeholder={t('partner.chooseCourse')}
            options={options}
            error={show('courseId')}
          />
        </div>
      )}
    </Modal>
  );
}
