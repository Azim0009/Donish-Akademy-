import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/core/api/axiosClient';
import { ENDPOINTS } from '@/core/api/endpoints';
import type { ApiResponse } from '@/core/api/types';
import type { Lesson, PartnerCourse, PartnerModule } from '@/core/types/models';

/** Проверка курсов партнёров: SuperAdmin — онлайн, директор — офлайн своего филиала */
const E = ENDPOINTS.partnerReview;
const get = <T>(url: string) => api.get<ApiResponse<T>>(url).then((r) => r.data.data);

export interface PartnerReviewItem {
  course: PartnerCourse;
  partnerName: string;
  modules: PartnerModule[];
}

export const usePartnerReviewQueue = () =>
  useQuery({ queryKey: ['partner-review'], queryFn: () => get<PartnerReviewItem[]>(E.list) });
export const usePartnerReviewLesson = (id: string | null) =>
  useQuery({
    queryKey: ['partner-review', 'lesson', id],
    queryFn: () => get<Lesson>(E.lesson(id!)),
    enabled: !!id,
  });

function useReviewMutation<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: ['partner-review'] }) });
}
export const useApprovePartnerCourse = () => useReviewMutation((id: string) => api.post(E.approve(id), {}));
export const useReturnPartnerCourse = () =>
  useReviewMutation((b: { id: string; comment: string }) => api.post(E.return(b.id), { comment: b.comment }));
