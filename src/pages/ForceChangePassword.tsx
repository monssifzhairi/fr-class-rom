import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Button, Input } from '../components/ui';
import { cn } from '../lib/utils';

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

  const passwordStrength = () => {
    if (newPassword.length === 0) return 0;
    let score = 0;
    if (newPassword.length >= 8) score += 1;
    if (/[A-Z]/.test(newPassword)) score += 1;
    if (/[0-9]/.test(newPassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(newPassword)) score += 1;
    return score;
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-base px-4 py-12 dark:bg-inverse">
      <div className="w-full max-w-md animate-fade-up">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500 via-accent-600 to-violet-600 text-white shadow-lg shadow-accent-600/25">
            <GraduationCap className="h-8 w-8" aria-hidden />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-accent-600 dark:text-accent-400">
            {t('tagline')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink dark:text-ink-inverse">
            {t('changePasswordTitle')}
          </h1>
          <p className="mt-2 text-sm text-ink-3 dark:text-ink-inverse-2">{t('changePasswordSubtitle')}</p>
          {profile && (
            <p className="mt-4 rounded-full bg-accent-50 px-3 py-1.5 text-xs font-semibold text-accent-700 dark:bg-accent-900/20 dark:text-accent-300">
              {profile.display_name} · @{profile.username}
            </p>
          )}
        </div>

        <div className="mt-7 rounded-xl border border-base-line bg-base p-5 shadow-sm dark:border-inverse-line dark:bg-inverse-2">
          <div className="flex items-center gap-2 rounded-lg bg-warning-light p-3 text-xs text-warning/90 dark:bg-warning/10 dark:text-warning/70">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
            <p>{t('mustChangePassword')}</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3">
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden />
              <Input
                label={t('newPassword')}
                type={show ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('newPasswordPlaceholder')}
                autoComplete="new-password"
                className="pl-10 pe-10"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 hover:text-ink hover:bg-base-2 dark:hover:bg-inverse-3"
                aria-label={show ? t('hidePassword') : t('showPassword')}
              >
                {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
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
            {newPassword.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs">
                <div className={`flex h-1.5 w-12 overflow-hidden rounded-full bg-base-2 dark:bg-inverse-3`}>
                  <div
                    className="h-full bg-accent-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, passwordStrength() * 25)}%` }}
                  />
                </div>
                <span className={cn(
                  'text-[10px] font-semibold uppercase tracking-wider',
                  passwordStrength() < 2 ? 'text-danger' : passwordStrength() < 4 ? 'text-warning' : 'text-success',
                )}>
                  {passwordStrength() < 2 ? 'Faible' : passwordStrength() < 4 ? 'Moyen' : 'Fort'}
                </span>
              </div>
            )}
            {newPassword.length >= 8 && newPassword === confirm && (
              <p className="flex items-center gap-1.5 text-xs text-success dark:text-success/70">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {t('passwordChanged')}
              </p>
            )}
            {error && (
              <p className="flex items-center gap-1.5 rounded-lg bg-danger-light p-2.5 text-sm font-medium text-danger dark:bg-danger/20 dark:text-danger/400" role="alert">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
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
