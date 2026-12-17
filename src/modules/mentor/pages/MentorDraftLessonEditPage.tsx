import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getApiErrorMessage } from '@/core/api/axiosClient';
import { PATHS } from '@/core/config/paths';
import { LessonEditor } from '@/shared/components/lesson-editor/LessonEditor';
import { ErrorState, Loader, toast } from '@/shared/ui';
import { useDraftLesson, useSaveDraftLesson } from '../api/mentorApi';
import { ReviewNote } from '../components/course/ReviewBadge';

/** Новый урок ментора (черновик): ученики его не видят, пока директор не примет */
export default function MentorDraftLessonEditPage() {
  const { t } = useTranslation();
  const { draftId = '' } = useParams();
  const { data, isLoading, isError, error, refetch } = useDraftLesson(draftId);
  const save = useSaveDraftLesson(draftId);

  if (isLoading) return <Loader />;
  if (isError || !data) return <ErrorState onRetry={refetch} error={error} />;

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
