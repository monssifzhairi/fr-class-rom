import { useState, type ReactNode } from 'react';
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
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-lg shadow-brand-600/25">
        <GraduationCap className="h-6 w-6" aria-hidden />
      </div>
      {!compact && (
        <div className="min-w-0">
          <p className="font-display text-base font-extrabold leading-tight tracking-tight text-ink dark:text-white">
            MONSSIF
          </p>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">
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

  const role = profile?.role ?? 'student';

  const navItems = [
    { to: '/dashboard', label: t('dashboard'), icon: <LayoutDashboard className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher', 'student'] },
    { to: '/assignments', label: t('assignments'), icon: <FileText className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher', 'student'] },
    { to: '/submissions', label: t('submissions'), icon: <ClipboardCheck className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher'] },
    { to: '/users', label: t('users'), icon: <Users className="h-5 w-5" aria-hidden />, roles: ['admin'] },
    { to: '/classes', label: t('classes'), icon: <School className="h-5 w-5" aria-hidden />, roles: ['admin'] },
    { to: '/audit', label: t('audit'), icon: <ScrollText className="h-5 w-5" aria-hidden />, roles: ['admin'] },
    { to: '/settings', label: t('settings'), icon: <Settings className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher', 'student'] },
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
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-night-3 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label={t('closeMenu')}
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Navigation principale">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                isActive
                  ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/25'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-ink dark:text-slate-300 dark:hover:bg-night-3 dark:hover:text-white',
              )
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-line p-4 dark:border-night-line">
        <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 dark:bg-night-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet-500 text-sm font-bold text-white">
            {profile?.display_name?.slice(0, 2).toUpperCase() ?? '?'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink dark:text-white" dir="auto">
              {profile?.display_name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              @{profile?.username} · {t(role as 'admin' | 'teacher' | 'student')}
            </p>
          </div>
          <button
            onClick={handleSignOut}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-500/10"
            aria-label={t('logout')}
            title={t('logout')}
          >
            <LogOut className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-surface-2 text-ink dark:bg-night dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-xl focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t('skipToContent')}
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-72 border-e border-line bg-surface dark:border-night-line dark:bg-night-2 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setMenuOpen(false)}
            aria-label={t('closeMenu')}
          />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-surface shadow-2xl animate-fade-in dark:bg-night-2">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-h-dvh flex-col lg:ps-72">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md dark:border-night-line dark:bg-night/85">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
            <button
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-night-3 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label={t('toggleMenu')}
            >
              <Menu className="h-6 w-6" aria-hidden />
            </button>
            <div className="lg:hidden">
              <Logo compact />
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                {t('classPlatform')}
              </p>
              <p className="font-display text-sm font-bold text-ink dark:text-white">
                {t('tagline')}
              </p>
            </div>
            <div className="ms-auto flex items-center gap-1.5">
              <button
                onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}
                className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-night-3"
                aria-label={t('language')}
                title={t('language')}
              >
                <span className={cn(lang === 'fr' && 'text-brand-600 dark:text-brand-400')}>FR</span>
                <span className="text-slate-300 dark:text-slate-600">/</span>
                <span className={cn(lang === 'ar' && 'text-brand-600 dark:text-brand-400')}>ع</span>
              </button>
              <button
                onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-night-3"
                aria-label={t('toggleTheme')}
                title={`${t('theme')} : ${t(theme as 'light' | 'dark' | 'system')}`}
              >
                {themeIcon}
              </button>
            </div>
          </div>
        </header>

        {/* Content */}
        <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 sm:px-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-safe backdrop-blur-md dark:border-night-line dark:bg-night-2/95 lg:hidden"
        aria-label="Navigation mobile"
      >
        <div className="mx-auto flex max-w-lg items-center justify-around px-2">
          {navItems.slice(0, 5).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 rounded-xl px-3 py-2 text-[11px] font-semibold',
                  isActive
                    ? 'text-brand-600 dark:text-brand-400'
                    : 'text-slate-500 dark:text-slate-400',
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
  );
}
