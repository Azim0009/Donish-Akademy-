import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import { PATHS } from '@/core/config/paths';
import { LessonEditor } from '@/shared/components/lesson-editor/LessonEditor';
import { ErrorState, Loader, toast } from '@/shared/ui';
import { useMentorLesson, useSaveMentorLesson } from '../api/mentorApi';
import { ReviewNote } from '../components/course/ReviewBadge';

/** Ментор наполняет урок курса своей группы: теория, видео, пример, задание, тест */
export default function MentorLessonEditPage() {
  const { t } = useTranslation();
  const { lessonId = '' } = useParams();
  const { data, isLoading, isError, refetch } = useMentorLesson(lessonId);
  const save = useSaveMentorLesson(lessonId);

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} />;

  return (
    <>
      <ReviewNote status={data.reviewStatus} comment={data.reviewComment} />
      <LessonEditor
        saveLabel={t('mentorCourse.saveDraft')}
      initial={data}
      back={{ to: PATHS.mentor.course, label: t('pages.mentor.course') }}
      saving={save.isPending}
      onSave={(l) =>
        save.mutate(l, {
          onSuccess: () => toast(t('mentorCourse.savedDraft')),
          onError: (e) => toast(getApiErrorMessage(e), 'error'),
        })
      }
      />
    </>
  );
}
