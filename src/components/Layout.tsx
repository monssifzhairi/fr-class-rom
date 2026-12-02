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
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/lib/types';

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
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/20">
        <GraduationCap className="h-5 w-5" aria-hidden />
      </div>
      {!compact && (
        <div className="min-w-0">
          <p className="font-display text-sm font-bold leading-tight tracking-tight text-foreground">
            MONSSIF
          </p>
          <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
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
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  type InstallPromptEvent = Event & { detail: { prompt: () => Promise<void> } };
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent['detail'] | null>(null);

  useEffect(() => {
    const handler = (e: InstallPromptEvent) => {
      e.preventDefault();
      setInstallPrompt(e.detail);
      const timer = setTimeout(() => setShowInstall(true), 5000);
      return () => clearTimeout(timer);
    };
    window.addEventListener('beforeinstallprompt', handler as unknown as EventListener);
    return () => window.removeEventListener('beforeinstallprompt', handler as unknown as EventListener);
  }, []);

  const role = profile?.role ?? 'student';

  const navItems: NavItem[] = [
    { to: '/dashboard', label: t('dashboard'), icon: <LayoutDashboard className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher', 'student'] as UserRole[] },
    { to: '/assignments', label: t('assignments'), icon: <FileText className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher', 'student'] as UserRole[] },
    { to: '/submissions', label: t('submissions'), icon: <ClipboardCheck className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher'] as UserRole[] },
    { to: '/users', label: t('users'), icon: <Users className="h-5 w-5" aria-hidden />, roles: ['admin'] as UserRole[] },
    { to: '/classe', label: t('classe'), icon: <School className="h-5 w-5" aria-hidden />, roles: ['admin', 'teacher'] as UserRole[] },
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

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:ps-4 focus:pt-4 focus:z-[70] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-1.5 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        {t('skipToContent')}
      </a>

      {/* Top masthead navigation — editorial, no sidebar */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <Logo compact />
          </div>

          {/* Primary navigation — horizontal, text-only */}
          <nav className="hidden lg:flex items-center gap-8" aria-label="Navigation principale">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'text-[11px] font-bold uppercase tracking-wider transition-colors',
                    isActive
                      ? 'text-primary underline underline-offset-4 decoration-primary/30 decoration-wavy'
                      : 'text-muted-foreground hover:text-foreground',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Controls — theme + user */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-accent/50"
              aria-label={t('toggleTheme')}
              title={`${t('theme')} : ${t(theme as 'light' | 'dark' | 'system')}`}
            >
              {themeIcon}
            </button>

            <div className="flex items-center gap-3 rounded-xl bg-accent/50 p-1">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                {profile?.display_name?.slice(0, 2).toUpperCase() ?? '?'}
              </div>
              <div className="hidden sm:block min-w-0">
                <p className="truncate text-sm font-bold text-foreground">{profile?.display_name}</p>
                <p className="truncate text-[9px] text-muted-foreground uppercase tracking-wider">
                  @{profile?.username}
                </p>
              </div>
              <button
                onClick={handleSignOut}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                aria-label={t('logout')}
                title={t('logout')}
              >
                <LogOut className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>

          {/* Mobile menu button */}
          <button
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-accent/50 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label={t('toggleMenu')}
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in"
            onClick={() => setMenuOpen(false)}
            aria-label={t('closeMenu')}
          />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-sidebar shadow-2xl animate-slide-up dark:bg-card border-r border-border/60">
            <div className="flex h-full flex-col">
              <div className="ps-4 pe-4 py-5 border-b border-border/60">
                <Logo />
              </div>

              <nav className="flex-1 space-y-0.5 overflow-y-auto ps-3 pe-3 py-3" aria-label="Navigation principale">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl ps-3 pe-3 py-2.5 text-sm font-medium transition-colors border-transparent',
                        isActive
                          ? 'bg-primary/10 text-primary-foreground border-start-2 border-primary ps-2'
                          : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                      )
                    }
                  >
                    {item.icon}
                    <span className="whitespace-nowrap">{item.label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="border-t border-border/60 p-4">
                <div className="flex items-center gap-3 rounded-xl bg-accent/50 p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                    {profile?.display_name?.slice(0, 2).toUpperCase() ?? '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-foreground">{profile?.display_name}</p>
                    <p className="truncate text-[9px] text-muted-foreground uppercase tracking-wider">
                      @{profile?.username}
                    </p>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={t('logout')}
                    title={t('logout')}
                  >
                    <LogOut className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Content */}
      <div className="flex min-h-dvh flex-col">
        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 pb-20">
          {children}
        </main>

        {/* PWA Install Prompt */}
        {showInstall && (
          <div className="fixed bottom-[90px] inset-x-1/2 -translate-x-1/2 z-[80] flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 shadow-xl animate-slide-up">
            <span className="text-sm text-foreground">{t('installPrompt')}</span>
            <button
              onClick={() => { if (installPrompt) installPrompt.prompt(); setShowInstall(false); }}
              className="flex h-8 items-center justify-center rounded-xl px-3 text-sm font-semibold text-primary hover:bg-accent/50"
            >
              Installer
            </button>
            <button
              onClick={() => setShowInstall(false)}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent/50"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}

        {/* Mobile bottom nav */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 pb-safe backdrop-blur-md lg:hidden"
          aria-label="Navigation mobile"
        >
          <div className="mx-auto flex max-w-md items-center justify-around px-2">
            {navItems.slice(0, 5).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-semibold transition-colors',
                    isActive
                      ? 'text-primary dark:text-primary'
                      : 'text-muted-foreground',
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
