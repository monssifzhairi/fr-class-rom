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
import { useTheme, type ColorIdentity } from '../contexts/ThemeContext';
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

function ThemeToggle({
  colorIdentity,
  setColorIdentity,
}: {
  colorIdentity: ColorIdentity;
  setColorIdentity: (id: ColorIdentity) => void;
}) {
  const isGraphite = colorIdentity === 'graphite';
  return (
    <button
      onClick={() => setColorIdentity(isGraphite ? 'emerald' : 'graphite')}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-accent/50 transition-colors"
      aria-label="Changer l’identité visuelle"
      title="Changer l’identité visuelle"
    >
      {isGraphite ? (
        <div className="flex h-5 w-5 items-center justify-center rounded-full border border-border/60 bg-background">
          <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </div>
      ) : (
        <div className="flex h-5 w-5 items-center justify-center rounded-full border border-border/60 bg-background">
          <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        </div>
      )}
    </button>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const { colorIdentity, theme, setTheme, resolvedTheme, setColorIdentity } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showInstall, setShowInstall] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt((e as any).detail);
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
      <div className="flex items-center justify-between px-5 py-5 border-b border-border">
        <Logo />
        <button
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-accent/50 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label={t('closeMenu')}
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Navigation principale">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-accent/50',
              )
            }
          >
            {item.icon}
            <span className="whitespace-nowrap">{item.label}</span>
          </NavLink>
        ))}

        <div className="mt-4 px-2">
          <ThemeToggle colorIdentity={colorIdentity} setColorIdentity={setColorIdentity} />
        </div>
      </nav>

      <div className="border-t border-border p-4">
        <div className="flex items-center gap-3 rounded-xl bg-accent/50 p-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
            {profile?.display_name?.slice(0, 2).toUpperCase() ?? '?'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-foreground" dir="auto">
              {profile?.display_name}
            </p>
            <p className="truncate text-[10px] text-muted-foreground uppercase tracking-wider">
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
  );

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-1.5 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        {t('skipToContent')}
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-72 border-r border-border bg-sidebar dark:bg-card lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in"
            onClick={() => setMenuOpen(false)}
            aria-label={t('closeMenu')}
          />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-sidebar shadow-2xl animate-slide-up dark:bg-card">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-h-dvh flex-col lg:ps-72">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
            <button
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-accent/50 lg:hidden"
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
                className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-accent/50"
                aria-label={t('language')}
                title={t('language')}
              >
                <span className={cn(lang === 'fr' && 'text-primary')}>FR</span>
                <span className="text-muted-foreground">/</span>
                <span className={cn(lang === 'ar' && 'text-primary')}>ع</span>
              </button>
              <button
                onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-accent/50"
                aria-label={t('toggleTheme')}
                title={`${t('theme')} : ${t(theme as 'light' | 'dark' | 'system')}`}
              >
                {themeIcon}
                <Bell className="h-4 w-4 text-muted-foreground ml-1.5" aria-hidden />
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
          <div className="fixed bottom-[90px] left-1/2 -translate-x-1/2 z-[80] flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 shadow-xl animate-slide-up">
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
          className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-safe backdrop-blur-md lg:hidden"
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
