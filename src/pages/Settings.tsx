import { useState, type FormEvent } from 'react';
import { User, Lock, Sun, Moon, MonitorSmartphone, Globe, Save, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme, type Theme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { supabase } from '../lib/supabase';
import { Button, Card, CardHeader, CardTitle, Input, useToasts, Toasts } from '../components/ui';
import { cn } from '../lib/utils';

export function Settings() {
  const { profile, changePassword, refreshProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const { toasts, push } = useToasts();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!displayName.trim()) {
      push(t('errorGeneric'), 'error');
      return;
    }
    setSavingProfile(true);
    const { error: dbError } = await supabase
      .from('profiles')
      .update({ display_name: displayName.trim() })
      .eq('id', profile.id);
    setSavingProfile(false);
    if (dbError) {
      push(dbError.message, 'error');
      return;
    }
    await refreshProfile();
    push(t('profileUpdated'));
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError(t('passwordTooShort'));
      return;
    }
    if (newPassword !== confirm) {
      setError(t('passwordsMismatch'));
      return;
    }
    setChanging(true);
    const { error: changeError } = await changePassword(newPassword);
    setChanging(false);
    if (changeError) {
      setError(changeError);
      return;
    }
    setNewPassword('');
    setConfirm('');
    push(t('passwordChanged'));
  };

  const themeOptions: { value: Theme; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: t('light'), icon: <Sun className="h-5 w-5" aria-hidden /> },
    { value: 'dark', label: t('dark'), icon: <Moon className="h-5 w-5" aria-hidden /> },
    { value: 'system', label: t('system'), icon: <MonitorSmartphone className="h-5 w-5" aria-hidden /> },
  ];

  return (
    <div className="flex flex-col gap-6">
      <Toasts toasts={toasts} />
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink dark:text-white sm:text-3xl">
          {t('settings')}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('accountSettings')}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Account */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-brand-600 dark:text-brand-400" aria-hidden /> {t('account')}
            </CardTitle>
          </CardHeader>
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4 px-5 pb-5">
            <div className="flex items-center gap-4 rounded-2xl bg-surface-2 p-4 dark:bg-night-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet-500 text-lg font-bold text-white">
                {(profile?.display_name ?? '?').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold text-ink dark:text-white" dir="auto">
                  {profile?.display_name}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  @{profile?.username} · {t(profile?.role as 'admin' | 'teacher' | 'student')}
                </p>
              </div>
            </div>
            <Input label={t('displayName')} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            <Input label={t('username')} value={profile?.username ?? ''} disabled hint="L’identifiant ne peut pas être modifié." />
            <Button type="submit" loading={savingProfile} className="self-start">
              <Save className="h-4 w-4" aria-hidden /> {t('save')}
            </Button>
          </form>
        </Card>

        {/* Security */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-brand-600 dark:text-brand-400" aria-hidden /> {t('security')}
            </CardTitle>
          </CardHeader>
          <form onSubmit={handleChangePassword} className="flex flex-col gap-4 px-5 pb-5">
            <div className="relative">
              <Input
                label={t('newPassword')}
                type={show ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('newPasswordPlaceholder')}
                autoComplete="new-password"
                className="pe-11"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute end-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label={show ? t('hidePassword') : t('showPassword')}
              >
                {show ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
              </button>
            </div>
            <Input
              label={t('confirmPassword')}
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t('newPasswordPlaceholder')}
              autoComplete="new-password"
            />
            {error && (
              <p className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden /> {error}
              </p>
            )}
            <Button type="submit" loading={changing} className="self-start">
              <Lock className="h-4 w-4" aria-hidden /> {t('changePassword')}
            </Button>
          </form>
        </Card>

        {/* Preferences */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-brand-600 dark:text-brand-400" aria-hidden /> {t('preferences')}
            </CardTitle>
          </CardHeader>
          <div className="grid gap-6 px-5 pb-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{t('theme')}</p>
              <div className="grid grid-cols-3 gap-2">
                {themeOptions.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setTheme(opt.value)}
                    aria-pressed={theme === opt.value}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-2xl border-2 px-3 py-3 text-sm font-semibold transition-colors',
                      theme === opt.value
                        ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-300'
                        : 'border-line text-slate-500 hover:border-slate-300 dark:border-night-line dark:text-slate-400 dark:hover:border-slate-600',
                    )}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{t('language')}</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setLang('fr')}
                  aria-pressed={lang === 'fr'}
                  className={cn(
                    'rounded-2xl border-2 px-3 py-3 text-sm font-semibold transition-colors',
                    lang === 'fr'
                      ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-300'
                      : 'border-line text-slate-500 hover:border-slate-300 dark:border-night-line dark:text-slate-400 dark:hover:border-slate-600',
                  )}
                >
                  Français
                </button>
                <button
                  onClick={() => setLang('ar')}
                  aria-pressed={lang === 'ar'}
                  className={cn(
                    'rounded-2xl border-2 px-3 py-3 text-sm font-semibold transition-colors',
                    lang === 'ar'
                      ? 'border-brand-600 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-300'
                      : 'border-line text-slate-500 hover:border-slate-300 dark:border-night-line dark:text-slate-400 dark:hover:border-slate-600',
                  )}
                >
                  العربية
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'سيتم التبديل إلى الاتجاه من اليمين إلى اليسار (RTL).' : 'L’interface passera en RTL pour l’arabe.'}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
