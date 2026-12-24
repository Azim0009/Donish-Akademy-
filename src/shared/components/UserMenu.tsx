import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { FiChevronDown, FiLogOut, FiMoon, FiSettings, FiSun } from 'react-icons/fi';
import { useAuthStore } from '@/core/auth/authStore';
import { useLogout } from '@/core/auth/useLogout';
import { PATHS } from '@/core/config/paths';
import { LANGUAGE_LABEL, LANGUAGES, type Language } from '@/core/i18n/i18n';
import { useThemeStore } from '@/core/theme/themeStore';
import { Avatar } from '@/shared/ui';
import { useClickOutside } from '@/shared/hooks/useClickOutside';

export function UserMenu({ settingsPath }: { settingsPath: string }) {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);
  const current = ((LANGUAGES as readonly string[]).includes(i18n.language) ? i18n.language : 'ru') as Language;

  if (!user) return null;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-ctl py-1 pl-1 pr-2 transition-colors hover:bg-sunken"
      >
        <Avatar name={user.name} src={user.avatarUrl} size={34} />
        <span className="hidden text-left leading-tight lg:block">
          <span className="block text-sm font-medium">{user.name}</span>
          <span className="block text-xs text-muted">{t(`roles.${user.role}`)}</span>
        </span>
        <FiChevronDown className="hidden text-muted lg:block" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-60 animate-pop-in rounded-card border border-line bg-surface p-1.5 shadow-pop">
          <div className="border-b border-line px-3 pb-3 pt-2">
            <p className="text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          {/* на телефоне язык и тема живут здесь (в шапке на них нет места) */}
          <div className="border-b border-line pb-2 pt-2 lg:hidden">
            <div className="flex items-center gap-1 px-1">
              {LANGUAGES.map((lng) => (
                <button
                  key={lng}
                  onClick={() => i18n.changeLanguage(lng)}
                  className={clsx(
                    'flex-1 rounded-ctl py-2 text-xs font-semibold transition-colors',
                    lng === current ? 'bg-brand-soft text-brand-strong' : 'text-muted hover:bg-sunken',
                  )}
                >
                  {LANGUAGE_LABEL[lng]}
                </button>
              ))}
            </div>
            <button onClick={toggleTheme} className="mt-1 flex w-full items-center gap-2.5 rounded-ctl px-3 py-2 text-left text-sm hover:bg-sunken">
              {theme === 'light' ? <FiMoon className="text-muted" /> : <FiSun className="text-muted" />}
              {t('switchers.theme')}
            </button>
          </div>
          <Link to={settingsPath} onClick={close} className="mt-1 flex items-center gap-2.5 rounded-ctl px-3 py-2 text-sm hover:bg-sunken">
            <FiSettings className="text-muted" /> {t('pages.common.settings')}
          </Link>
          <button
            onClick={async () => {
              await logout();
              navigate(PATHS.login);
            }}
            className="flex w-full items-center gap-2.5 rounded-ctl px-3 py-2 text-left text-sm text-danger hover:bg-danger-soft"
          >
            <FiLogOut /> {t('common.logout')}
          </button>
        </div>
      )}
    </div>
  );
}
