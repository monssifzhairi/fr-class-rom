import { useState, useEffect, type ReactNode } from 'react';

import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Users,
  School,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  MonitorSmartphone,
  GraduationCap,
  ClipboardCheck,
  ScrollText,
  Bell,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { cn } from '../lib/utils';
import type { UserRole } from '../lib/types';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  roles: UserRole[];
}

export type { NavItem };

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent-600 to-accent-800 text-white shadow-lg shadow-accent-600/25">
        <GraduationCap className="h-5 w-5" aria-hidden />
      </div>
      {!compact && (
        <div className="min-w-0">
          <p className="font-display text-sm font-extrabold leading-tight tracking-tight text-ink dark:text-ink-inverse">
            MONSSIF
          </p>
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-accent-600 dark:text-accent-400">
            Classroom
          </p>
        </div>
      )}
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt((e as any).detail);
      // Show install prompt after a short delay, not immediately
      const timer = setTimeout(() => setShowInstall(true), 5000);
      return () => clearTimeout(timer);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const role = profile?.role ?? 'student';

  const navItems: NavItem[] = [
    { to: '/dashboard', label: t('dashboard'), icon: <LayoutDashboard className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher', 'student'] as UserRole[] },
    { to: '/assignments', label: t('assignments'), icon: <FileText className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher', 'student'] as UserRole[] },
    { to: '/submissions', label: t('submissions'), icon: <ClipboardCheck className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher'] as UserRole[] },
    { to: '/users', label: t('users'), icon: <Users className="h-5 w-5" aria-hidden />, roles: ['admin'] as UserRole[] },
    { to: '/classes', label: t('classes'), icon: <School className="h-5 w-5" aria-hidden />, roles: ['admin'] as UserRole[] },
    { to: '/audit', label: t('audit'), icon: <ScrollText className="h-5 w-5" aria-hidden />, roles: ['admin'] as UserRole[] },
    { to: '/settings', label: t('settings'), icon: <Settings className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher', 'student'] as UserRole[] },
  ].filter((item) => item.roles.includes(role));

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const themeIcon =
    theme === 'system' ? (
      <MonitorSmartphone className="h-5 w-5" aria-hidden />
    ) : resolvedTheme === 'dark' ? (
      <Sun className="h-5 w-5" aria-hidden />
    ) : (
      <Moon className="h-5 w-5" aria-hidden />
    );

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Logo />
        <button
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label={t('closeMenu')}
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Navigation principale">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-accent-600 text-white shadow-sm shadow-accent-600/20'
                  : 'text-ink-2 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3',
              )
            }
          >
            {item.icon}
            <span className="whitespace-nowrap">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-base-line p-4 dark:border-inverse-line">
        <div className="flex items-center gap-3 rounded-xl bg-base-2 p-3 dark:bg-inverse-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-500 via-accent-600 to-violet-600 text-xs font-bold text-white">
            {profile?.display_name?.slice(0, 2).toUpperCase() ?? '?'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink dark:text-ink-inverse" dir="auto">
              {profile?.display_name}
            </p>
            <p className="truncate text-[10px] text-ink-3 dark:text-ink-inverse-2 uppercase tracking-wider">
              @{profile?.username}
            </p>
          </div>
          <button
            onClick={handleSignOut}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-danger/10 hover:text-danger dark:text-ink-inverse-2 dark:hover:bg-danger/20"
            aria-label={t('logout')}
            title={t('logout')}
          >
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-base text-ink dark:bg-inverse dark:text-ink-inverse">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-accent-600 focus:px-3 focus:py-1.5 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t('skipToContent')}
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-72 border-e border-base-line bg-base dark:border-inverse-line dark:bg-inverse-2 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm animate-fade-in"
            onClick={() => setMenuOpen(false)}
            aria-label={t('closeMenu')}
          />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-base shadow-xl animate-slide-up dark:bg-inverse-2">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-h-dvh flex-col lg:ps-72">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-base-line bg-base/85 backdrop-blur-md dark:border-inverse-line dark:bg-inverse-2/85">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
            <button
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label={t('toggleMenu')}
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
            <div className="hidden lg:block">
              <Logo compact />
            </div>
            <div className="ms-auto flex items-center gap-1.5">
              <button
                onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}
                className="flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-ink-2 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3"
                aria-label={t('language')}
                title={t('language')}
              >
                <span className={cn(lang === 'fr' && 'text-accent-600 dark:text-accent-400')}>FR</span>
                <span className="text-ink-3 dark:text-ink-inverse-2">/</span>
                <span className={cn(lang === 'ar' && 'text-accent-600 dark:text-accent-400')}>ع</span>
              </button>
              <button
                onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3"
                aria-label={t('toggleTheme')}
                title={`${t('theme')} : ${t(theme as 'light' | 'dark' | 'system')}`}
              >
                {themeIcon}
                <Bell className="h-4 w-4 text-ink-3 dark:text-ink-inverse-2 ml-1.5" aria-hidden />
              </button>
            </div>
          </div>
        </header>

        {/* Content */}
        <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:pb-10">
          {children}
        </main>

        {/* PWA Install Prompt */}
        {showInstall && (
          <div className="fixed bottom-[90px] left-1/2 -translate-x-1/2 z-[80] flex items-center gap-2 rounded-lg border border-base-line bg-base px-4 py-2.5 shadow-xl animate-slide-up dark:border-inverse-line dark:bg-inverse-2">
            <span className="text-sm text-ink-2 dark:text-ink-inverse-2">Installer MONSSIF CLASSROOM ?</span>
            <button
              onClick={() => { if (installPrompt) installPrompt.prompt(); setShowInstall(false); }}
              className="flex h-8 items-center justify-center rounded-lg px-3 text-sm font-semibold text-accent-600 hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-900/20"
            >
              Installer
            </button>
            <button
              onClick={() => setShowInstall(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-3 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}

        {/* Mobile bottom nav */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-base-line bg-base/95 pb-safe backdrop-blur-md dark:border-inverse-line dark:bg-inverse-2/95 lg:hidden"
          aria-label="Navigation mobile"
        >
          <div className="mx-auto flex max-w-md items-center justify-around px-2">
            {navItems.slice(0, 5).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 rounded-lg px-3 py-2 text-[10px] font-semibold transition-colors',
                    isActive
                      ? 'text-accent-600 dark:text-accent-400'
                      : 'text-ink-3 dark:text-ink-inverse-2',
                  )
                }
              >
                {item.icon}
                <span className="max-w-[64px] truncate">{item.label}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
