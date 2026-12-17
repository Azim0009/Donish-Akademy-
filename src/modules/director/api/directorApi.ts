import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/core/api/axiosClient';
import { ENDPOINTS } from '@/core/api/endpoints';
import type { ApiResponse } from '@/core/api/types';
import type { Period } from '@/shared/lib/period';
import type { LeadSource } from '@/core/types/models';
import type { DirectorAssignable } from '@/core/auth/access';

/** Кого директор добавляет в филиал: сотрудников и учеников */
export type DirectorUserRole = DirectorAssignable | 'student';
import type {
  Group,
  GroupFormat,
  Lesson,
  LessonSummary,
  Track,
  TrackModule,
  UserListItem,
} from '@/core/types/models';

const E = ENDPOINTS.director;
const get = <T>(url: string, params?: object) =>
  api.get<ApiResponse<T>>(url, { params }).then((r) => r.data.data);

export interface DirectorDashboard {
  period: Period;
  branchName: string;
  kpi: Record<
    'students' | 'groups' | 'mentors' | 'applications' | 'revenue',
    { value: number; delta: number }
  >;
  groups: Group[];
  mentorLoad: { id: string; name: string; groups: number; students: number; load: number }[];
  applications: {
    id: string;
    name: string;
    source: LeadSource;
    course: string;
    createdAt: string;
  }[];
  today: {
    groupId: string;
    groupName: string;
    trackTitle: string;
    mentorName: string | null;
    from: string;
    to: string;
    startsAt: string;
    endsAt: string;
  }[];
  reviews: { groupId: string; groupName: string; count: number; mentorName: string | null }[];
  pendingTotal: number;
}
export interface DirectorStats {
  daily: { label: string; active: number }[];
  registrations: { label: string; value: number }[];
  byGroup: { name: string; progress: number; students: number }[];
  completedModules: number;
  activeStudents: number;
  registrationsMonth: number;
}

const keys = {
  all: ['director'] as const,
  dashboard: ['director', 'dashboard'] as const,
  tracks: ['director', 'tracks'] as const,
  modules: (id: string) => ['director', 'modules', id] as const,
  lessons: (id: string) => ['director', 'lessons', id] as const,
  lesson: (id: string) => ['director', 'lesson', id] as const,
  groups: (s: string) => ['director', 'groups', s] as const,
  group: (id: string) => ['director', 'group', id] as const,
  users: (p: object) => ['director', 'users', p] as const,
  user: (id: string) => ['director', 'user', id] as const,
  stats: ['director', 'stats'] as const,
};

export const useDirectorDashboard = (period: Period = 7) =>
  useQuery({
    queryKey: [...keys.dashboard, period],
    queryFn: () => get<DirectorDashboard>(E.dashboard, { period }),
    placeholderData: keepPreviousData,
  });
export const useDirectorTracks = () =>
  useQuery({ queryKey: keys.tracks, queryFn: () => get<Track[]>(E.tracks) });
export const useDirectorModules = (trackId: string) =>
  useQuery({
    queryKey: keys.modules(trackId),
    queryFn: () => get<{ track: Track; modules: TrackModule[] }>(E.trackModules(trackId)),
  });
export const useDirectorLessons = (moduleId: string) =>
  useQuery({
    queryKey: keys.lessons(moduleId),
    queryFn: () => get<{ module: TrackModule; track: Track }>(E.moduleLessons(moduleId)),
  });
export const useDirectorLesson = (id: string) =>
  useQuery({ queryKey: keys.lesson(id), queryFn: () => get<Lesson>(E.lesson(id)) });
export const useDirectorGroups = (search = '') =>
  useQuery({
    queryKey: keys.groups(search),
    queryFn: () => get<Group[]>(E.groups, { search }),
    placeholderData: keepPreviousData,
  });
export const useDirectorGroup = (id: string) =>
  useQuery({
    queryKey: keys.group(id),
    queryFn: () => get<{ group: Group; members: UserListItem[] }>(E.group(id)),
  });
export const useDirectorUsers = (params: {
  /** staff — все сотрудники филиала */
  role: DirectorUserRole | 'staff';
  search?: string;
  groupId?: string;
}) =>
  useQuery({
    queryKey: keys.users(params),
    queryFn: () => get<UserListItem[]>(E.users, params),
    placeholderData: keepPreviousData,
  });
/** Ученики по страницам (по 50): поиск и фильтр делает сервер, total — сколько всего */
export const useDirectorUsersPage = (params: { role: DirectorUserRole; search?: string; groupId?: string; page: number }) =>
  useQuery({
    queryKey: keys.users({ ...params, paged: true }),
    queryFn: () =>
      api
        .get<ApiResponse<UserListItem[]>>(E.users, {
          params: { ...params, search: params.search || undefined, groupId: params.groupId || undefined },
        })
        .then((r) => ({ rows: r.data.data, total: r.data.meta?.total ?? r.data.data.length, pageSize: r.data.meta?.pageSize ?? 50 })),
    placeholderData: keepPreviousData,
  });
export const useDirectorUser = (id: string) =>
  useQuery({
    queryKey: keys.user(id),
    queryFn: () => get<{ user: UserListItem; groups: Group[] }>(E.user(id)),
  });
export const useDirectorStats = () =>
  useQuery({ queryKey: keys.stats, queryFn: () => get<DirectorStats>(E.statistics) });

function useDirectorMutation<TVars, TRes>(fn: (v: TVars) => Promise<TRes>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}
const post = <T>(url: string, body: unknown) =>
  api.post<ApiResponse<T>>(url, body).then((r) => r.data.data);

/** Удалить курс: только без групп и без прогресса учеников */
export const useDeleteTrack = () => useDirectorMutation((id: string) => api.delete(E.track(id)));
export const useCreateTrack = () =>
  useDirectorMutation((b: { title: string; description: string }) => post<Track>(E.tracks, b));
export const useCreateModule = (trackId: string) =>
  useDirectorMutation((b: { title: string; description: string }) =>
    post<TrackModule>(E.trackModules(trackId), b),
  );
export const useReorderModules = (trackId: string) =>
  useDirectorMutation((order: string[]) => api.put(E.trackModules(trackId), { order }));
export const useCreateLesson = (moduleId: string) =>
  useDirectorMutation((b: { title: string; durationMinutes: number }) =>
    post<LessonSummary>(E.moduleLessons(moduleId), b),
  );
export const useSaveLesson = (id: string) =>
  useDirectorMutation((b: Lesson) => api.put(E.lesson(id), b));
export const useCreateGroup = () =>
  useDirectorMutation(
    (b: {
      name: string;
      trackId: string;
      mentorId: string;
      schedule: string;
      capacity: number;
      format: GroupFormat;
      room?: string;
    }) => post<Group>(E.groups, b),
  );
/** Формат группы: онлайн или офлайн (кабинет / адрес) */
export const useUpdateGroupFormat = (id: string) =>
  useDirectorMutation((b: { format: GroupFormat; room: string | null }) =>
    api.patch<ApiResponse<Group>>(E.group(id), b).then((r) => r.data.data),
  );
/** Название и ментор группы. Курс не меняется */
export const useUpdateGroup = (id: string) =>
  useDirectorMutation((b: { name: string; mentorId: string }) =>
    api.patch<ApiResponse<Group>>(E.group(id), b).then((r) => r.data.data),
  );
/** Запрос SuperAdmin на удаление группы (только пустой) */
export const useRequestGroupDelete = (id: string) =>
  useDirectorMutation((b: { comment: string }) =>
    api.post<ApiResponse<Group>>(E.groupDeleteRequest(id), b).then((r) => r.data.data),
  );
export const useCreateUser = () =>
  useDirectorMutation(
    (b: {
      name: string;
      email?: string;
      phone: string;
      role: DirectorUserRole;
      groupId?: string;
      login?: string;
      password?: string;
    }) => post<UserListItem>(E.users, b),
  );
export const useUpdateUser = (id: string) =>
  useDirectorMutation((b: object) =>
    api.patch<ApiResponse<UserListItem>>(E.user(id), b).then((r) => r.data.data),
  );
export const useDeleteUser = (id: string) => useDirectorMutation(() => api.delete(E.user(id)));
export const useSaveAccess = (id: string) =>
  useDirectorMutation((b: { roles: string[]; deniedSections: string[] }) =>
    api.patch<ApiResponse<UserListItem>>(E.userAccess(id), b).then((r) => r.data.data),
  );
/** Ментору: можно / нельзя добавлять модули и уроки */
export const useLessonAccess = () =>
  useDirectorMutation(({ id, enabled }: { id: string; enabled: boolean }) =>
    api.patch<ApiResponse<UserListItem>>(E.userLessonAccess(id), { enabled }).then((r) => r.data.data),
  );
/** Снять блок входа после неверных паролей */
export const useUnlockLogin = () =>
  useDirectorMutation((id: string) =>
    api.post<ApiResponse<UserListItem>>(E.userUnlock(id)).then((r) => r.data.data),
  );
export const useToggleBlock = () =>
  useDirectorMutation((id: string) =>
    api.patch<ApiResponse<UserListItem>>(E.userBlock(id)).then((r) => r.data.data),
  );

// --- Проверка уроков ментора (по модулям = месяцам) ---
export interface ReviewItem {
  id: string;
  /** new — новый урок; edit — правка принятого урока */
  kind: 'new' | 'edit';
  title: string;
  authorName: string;
  lessonId: string | null;
}
export interface ReviewModule {
  id: string;
  /** module — принятый модуль; draft — новый модуль ментора */
  kind: 'module' | 'draft';
  title: string;
  order: number;
  authorName: string;
  items: ReviewItem[];
}
export interface ReviewTrack {
  id: string;
  title: string;
  modules: ReviewModule[];
}
export const useReviewQueue = () =>
  useQuery({ queryKey: ['director', 'review'], queryFn: () => get<ReviewTrack[]>(E.review) });
export const useReviewLesson = (id: string | null) =>
  useQuery({
    queryKey: ['director', 'review', 'lesson', id],
    queryFn: () => get<{ draft: Lesson; current: Lesson | null }>(E.reviewLesson(id!)),
    enabled: !!id,
  });
export const useApproveModule = () =>
  useDirectorMutation((moduleId: string) => post<{ sent: number }>(E.reviewApprove(moduleId), {}));
export const useReturnModule = () =>
  useDirectorMutation((b: { moduleId: string; comment: string }) =>
    post<{ sent: number }>(E.reviewReturn(b.moduleId), { comment: b.comment }),
  );
