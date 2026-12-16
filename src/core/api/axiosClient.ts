import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import i18n from 'i18next';
import { env } from '@/core/config/env';
import { useAuthStore } from '@/core/auth/authStore';
import { ENDPOINTS } from './endpoints';
import type { ApiResponse } from './types';

export const api = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true, // refresh-токен в httpOnly cookie
});

// 1) Добавляем access-токен в каждый запрос.
//    Пропуск берём ЗАРАНЕЕ, а не после ошибки 401:
//    - после обновления страницы токена в памяти нет → сначала /auth/refresh, потом запрос;
//    - токену осталось меньше минуты → тоже сначала обновляем.
//    Так в Network и в логе бэкенда нет лишних красных 401.
api.interceptors.request.use(async (config) => {
  const isAuthCall = config.url?.startsWith('/auth/');
  const accessToken = isAuthCall ? useAuthStore.getState().accessToken : await freshToken();
  const { user } = useAuthStore.getState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  // Пустые фильтры (groupId: '', search: '') не отправляем — иначе backend ждёт UUID и отвечает 422
  if (config.params && typeof config.params === 'object') {
    config.params = Object.fromEntries(
      Object.entries(config.params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    );
  }
  // Только для моков: подсказываем MSW, какая роль делает запрос.
  // Реальный backend берёт роль из JWT, этот заголовок он игнорирует.
  if (env.useMocks && user) {
    config.headers['X-Mock-Role'] = user.role;
    config.headers['X-Mock-User'] = user.id;
  }
  return config;
});

// 2) Запасной вариант: если всё же пришёл 401 — один раз обновляем токен и повторяем запрос.
//    Если несколько запросов упали одновременно, refresh всё равно вызывается один раз.
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const res = await axios.post<ApiResponse<{ accessToken: string }>>(
    env.apiUrl + ENDPOINTS.auth.refresh,
    null,
    { withCredentials: true },
  );
  return res.data.data.accessToken;
}

/** Когда истекает токен (мс). JWT = три части через точку, во второй — JSON с exp (в секундах). */
function tokenExpiresAt(token: string): number | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const exp = (JSON.parse(atob(part)) as { exp?: unknown }).exp;
    return typeof exp === 'number' ? exp * 1000 : null;
  } catch {
    return null; // не JWT (например, демо-токен моков) — считаем свежим
  }
}

/** Рабочий токен для запроса: если его нет или он вот-вот истечёт — сначала обновляем. */
async function freshToken(): Promise<string | null> {
  const { accessToken, user } = useAuthStore.getState();
  if (!user) return accessToken; // не вошёл — обновлять нечего
  if (accessToken) {
    const exp = tokenExpiresAt(accessToken);
    if (exp === null || exp - Date.now() > 60_000) return accessToken;
  }
  try {
    // все одновременные запросы ждут ОДИН refresh (refresh-токен одноразовый)
    refreshPromise ??= refreshAccessToken().finally(() => (refreshPromise = null));
    const token = await refreshPromise;
    useAuthStore.getState().setAccessToken(token);
    return token;
  } catch {
    useAuthStore.getState().logout(); // сессия кончилась — на страницу входа
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;
    const isAuthCall = original?.url?.startsWith('/auth/');

    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        refreshPromise ??= refreshAccessToken().finally(() => (refreshPromise = null));
        const token = await refreshPromise;
        useAuthStore.getState().setAccessToken(token);
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        useAuthStore.getState().logout();
      }
    }
    return Promise.reject(error);
  },
);

/** Достаёт понятное сообщение об ошибке из ответа API */
export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiResponse<null>>(error)) {
    const msg = error.response?.data?.error?.message;
    if (msg) return msg;
    // ответ не от API (нет нашего формата): демо-данные MSW не запустились в этом окне
    if (env.useMocks && (!error.response || error.response.status === 404))
      return i18n.t('errors.mocksOff');
    return error.message;
  }
  return 'Unknown error';
}
