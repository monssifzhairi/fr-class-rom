import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Button, Input } from '../components/ui';

export function ForceChangePassword() {
  const { changePassword, profile, signOut } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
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
    setLoading(true);
    const { error: changeError } = await changePassword(newPassword);
    setLoading(false);
    if (changeError) {
      setError(changeError);
      return;
    }
    navigate('/dashboard', { replace: true });
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface-2 px-5 py-10 dark:bg-night">
      <div className="w-full max-w-md animate-fade-up">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-lg shadow-brand-600/25">
            <GraduationCap className="h-9 w-9" aria-hidden />
          </div>
          <p className="mt-5 text-sm font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">
            {t('tagline')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink dark:text-white">
            {t('changePasswordTitle')}
          </h1>
          <p className="mt-2 text-slate-500 dark:text-slate-400">{t('changePasswordSubtitle')}</p>
          {profile && (
            <p className="mt-3 rounded-full bg-brand-50 px-4 py-1.5 text-sm font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
              {profile.display_name} · @{profile.username}
            </p>
          )}
        </div>

        <div className="mt-8 rounded-3xl border border-line bg-surface p-6 shadow-sm dark:border-night-line dark:bg-night-2">
          <div className="flex gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden />
            <p>{t('mustChangePassword')}</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <div className="relative">
              <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
              <Input
                label={t('newPassword')}
                type={show ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('newPasswordPlaceholder')}
                autoComplete="new-password"
                className="ps-11 pe-11"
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
            {newPassword.length >= 8 && newPassword === confirm && (
              <p className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" aria-hidden /> {t('passwordChanged')}
              </p>
            )}
            {error && (
              <p className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden /> {error}
              </p>
            )}
            <Button type="submit" size="lg" loading={loading} className="w-full">
              {t('continue')}
            </Button>
            <Button type="button" variant="ghost" onClick={handleSignOut} className="w-full">
              {t('logout')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
