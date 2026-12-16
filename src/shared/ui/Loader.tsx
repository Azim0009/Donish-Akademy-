import { useTranslation } from 'react-i18next';
import { Spinner } from './Spinner';

export function Loader() {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted" role="status">
      <Spinner className="h-5 w-5 text-brand" /> {t('common.loading')}
    </div>
  );
}

export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <div className={`animate-pulse rounded-ctl bg-sunken ${className}`} />;
}

/** Текст ошибки от нашего API ({ error: { message } }), если он есть */
function apiMessage(error: unknown): string | null {
  const msg = (error as { response?: { data?: { error?: { message?: unknown } } } } | null)?.response?.data?.error
    ?.message;
  return typeof msg === 'string' && msg ? msg : null;
}

/** Ошибка загрузки. Передай error — покажем причину от сервера (например «Профиль партнёра не найден»). */
export function ErrorState({ onRetry, error }: { onRetry?: () => void; error?: unknown }) {
  const { t } = useTranslation();
  const reason = apiMessage(error);
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <p className="font-medium">{t('common.error')}</p>
      {reason && <p className="max-w-md text-sm text-muted">{reason}</p>}
      {onRetry && (
        <button onClick={onRetry} className="text-sm font-medium text-brand-strong underline-offset-4 hover:underline">
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}
