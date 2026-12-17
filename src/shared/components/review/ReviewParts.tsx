import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiFileText } from 'react-icons/fi';
import type { Lesson } from '@/core/types/models';
import { TheoryStep } from '@/modules/student/components/lesson/steps/TheoryStep';
import { Button, Modal, Textarea } from '@/shared/ui';

/** Общие части проверки уроков: у директора (ментор, партнёр) и у SuperAdmin (партнёр) */
export function LessonBody({ lesson }: { lesson: Lesson }) {
  const { t } = useTranslation();
  return (
    <>
      <LessonFacts lesson={lesson} />
      {lesson.theoryContent ? (
        <TheoryStep content={lesson.theoryContent} />
      ) : (
        <p className="text-sm text-muted">{t('review.noTheory')}</p>
      )}
    </>
  );
}

function LessonFacts({ lesson }: { lesson: Lesson }) {
  const { t } = useTranslation();
  const facts = [
    `${t('review.duration')}: ${lesson.durationMinutes} ${t('review.min')}`,
    lesson.videoUrl ? `${t('review.video')}: ${lesson.videoUrl}` : t('review.noVideo'),
    `${t('review.quiz')}: ${lesson.quiz.length}`,
    lesson.exercise?.title ? `${t('review.exercise')}: ${lesson.exercise.title}` : t('review.noExercise'),
  ];
  return (
    <ul className="flex flex-col gap-1 rounded-ctl bg-sunken p-3 text-[13px]">
      {facts.map((f) => (
        <li key={f} className="flex items-center gap-2 break-all">
          <FiFileText className="shrink-0 text-muted" /> {f}
        </li>
      ))}
    </ul>
  );
}

export function ReturnModal({
  title,
  saving,
  onSave,
  onClose,
}: {
  title: string;
  saving: boolean;
  onSave: (comment: string) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [comment, setComment] = useState('');
  const [tried, setTried] = useState(false);
  const error = tried && comment.trim().length < 3 ? t('review.commentError') : undefined;
  return (
    <Modal
      open
      onClose={onClose}
      title={t('review.returnTitle', { name: title })}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            loading={saving}
            onClick={() => {
              setTried(true);
              if (comment.trim().length >= 3) onSave(comment.trim());
            }}
          >
            {t('review.return')}
          </Button>
        </>
      }
    >
      <Textarea
        label={t('review.comment')}
        rows={4}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        error={error}
        placeholder={t('review.commentPlaceholder')}
      />
    </Modal>
  );
}
