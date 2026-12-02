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
  Sun,
  Moon,
  MonitorSmartphone,
  ChevronRight,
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
    <div className="flex items-center gap-2.5 px-3 py-3 min-w-0">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/20">
        <span className="text-[10px] font-display font-black tracking-tighter">
          M
        </span>
      </div>
      {!compact && (
        <div className="min-w-0 truncate">
          <p className="font-display text-xs font-bold leading-tight tracking-tight text-foreground uppercase tracking-widest">
            monssif
          </p>
          <p className="text-[8px] font-bold uppercase tracking-[0.25em] text-primary">
            atelier
          </p>
        </div>
      )}
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const { theme, setTheme, resolvedTheme, colorIdentity, setColorIdentity } = useTheme();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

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

      {/* Left sidebar — compact editorial navigation */}
      <aside
        className={cn(
          'fixed inset-y-0 start-0 z-40 border-r border-border/60 bg-background/80 backdrop-blur-md flex flex-col transition-all duration-300',
          sidebarExpanded ? 'w-64' : 'w-20',
        )
      }
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between">
            <div
              onClick={() => setSidebarExpanded(!sidebarExpanded)}
              className="flex h-14 w-full items-center cursor-pointer"
              aria-label="Développer le menu"
            >
              <Logo compact={!sidebarExpanded} />
              {sidebarExpanded && (
                <ChevronRight
                  className="ml-auto h-4 w-4 text-muted-foreground transition-transform duration-300"
                  style={{ transform: 'rotate(90deg)' }}
                  aria-hidden
                />
              )}
            </div>
            <button
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-accent/50 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label={t('toggleMenu')}
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto space-y-1 px-1 py-4" aria-label="Navigation principale">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive: active }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors border-transparent',
                    active
                      ? 'bg-primary/10 text-primary-foreground border-start-2 border-primary ps-2'
                      : sidebarExpanded
                        ? 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                        : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground',
                  )
                }
              >
                {item.icon}
                {sidebarExpanded && <span className="whitespace-nowrap truncate">{item.label}</span>}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-border/60 p-3 space-y-2">
            <div className="flex items-center justify-between px-2 py-2">
              <span className="text-[9px] font-bold uppercase tracking-wider text-text-tertiary">
                {t('apparence')}
              </span>
            </div>
            <button
              onClick={() =>
                setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')
              }
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-accent/50"
              aria-label={t('toggleTheme')}
              title={`${t('theme')} : ${t(theme as 'light' | 'dark' | 'system')}`}
            >
              {themeIcon}
            </button>
            <button
              onClick={() => setColorIdentity(colorIdentity === 'graphite' ? 'emerald' : 'graphite')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-accent/50"
              aria-label="Changer l'identité couleur"
              title={`Identité : ${colorIdentity}`}
            >
              {colorIdentity === 'graphite' ? (
                <div className="h-4 w-4 rounded-full bg-amber-400 shadow" aria-hidden />
              ) : (
                <div className="h-4 w-4 rounded-full bg-emerald-500 shadow" aria-hidden />
              )}
            </button>
          </div>

          <div className="mt-auto pt-4 pb-2">
            <button
              onClick={handleSignOut}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-accent/50 hover:text-destructive transition-colors"
              aria-label={t('logout')}
              title={t('logout')}
            >
              <LogOut className="h-4 w-4" aria-hidden />
              {sidebarExpanded && <span className="whitespace-nowrap">{t('logout')}</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in"
            onClick={() => setMenuOpen(false)}
            aria-label={t('closeMenu')}
          />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-background shadow-2xl animate-slide-up dark:bg-card border-r border-border/60">
            <div className="flex h-full flex-col">
              <div className="ps-4 pe-4 py-5 border-b border-border/60">
                <Logo compact={false} />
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
                <div className="flex items-center gap-3 rounded-xl bg-accent/50 p-3 mb-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                    {profile?.display_name?.slice(0, 2).toUpperCase() ?? '?'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-foreground">{profile?.display_name}</p>
                    <p className="truncate text-[9px] text-muted-foreground uppercase tracking-wider">
                      @{profile?.username}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                  aria-label={t('logout')}
                  title={t('logout')}
                >
                  <LogOut className="h-4 w-4" aria-hidden />
                  {t('logout')}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Content */}
      <div className={cn('flex min-h-dvh flex-col', sidebarExpanded ? 'ps-64' : 'ps-20')}>
        <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 pb-20">
          {children}
        </main>
      </div>
    </div>
  );
}
