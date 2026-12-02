import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button, Input } from '@/components/ui';
import { cn } from '@/lib/utils';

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
    <div className="bg-surface min-h-dvh flex flex-col items-center justify-start px-6 py-12 sm:py-16">
      <div className="w-full max-w-md animate-slide-up">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground border border-primary/20">
            <GraduationCap className="h-6 w-6" aria-hidden />
          </div>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-primary">
            {t('tagline')}
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t('changePasswordTitle')}
          </h1>
          <p className="mt-2 text-sm text-text-secondary">{t('changePasswordSubtitle')}</p>
          {profile && (
            <p className="mt-4 rounded-lg border border-border/60 bg-surface-alt px-3 py-1.5 text-[10px] font-bold text-text-tertiary uppercase tracking-wider">
              {profile.display_name} · @{profile.username}
            </p>
          )}
        </div>

        <div className="mt-6 rounded-lg border border-border/60 bg-surface p-5">
          <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-[10px] text-warning-foreground">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
            <p>{t('mustChangePassword')}</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <div className="relative">
              <Lock className="pointer-events-none absolute ps-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary" aria-hidden />
              <Input
                label={t('newPassword')}
                type={show ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('newPasswordPlaceholder')}
                autoComplete="new-password"
                className="ps-10 pe-10 input-hair"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute pe-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-text-tertiary hover:text-foreground hover:bg-surface-alt transition-colors"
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
              className="input-hair"
            />
            {newPassword.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs">
                <div className="flex h-1.5 w-12 overflow-hidden rounded-full bg-surface-alt">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.min(100, passwordStrength() * 25)}%` }}
                  />
                </div>
                <span className={cn(
                  'text-[10px] font-bold uppercase tracking-wider',
                  passwordStrength() < 2 ? 'text-destructive' : passwordStrength() < 4 ? 'text-warning' : 'text-success',
                )}>
                  {passwordStrength() < 2 ? 'Faible' : passwordStrength() < 4 ? 'Moyen' : 'Fort'}
                </span>
              </div>
            )}
            {newPassword.length >= 8 && newPassword === confirm && (
              <p className="flex items-center gap-1.5 text-xs text-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {t('passwordChanged')}
              </p>
            )}
            {error && (
              <p className="flex items-center gap-1.5 rounded-lg border border-destructive/20 bg-destructive/5 p-2.5 text-sm font-medium text-destructive" role="alert">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
              </p>
            )}
            <Button type="submit" size="lg" loading={loading} className="w-full btn-primary-soft">
              {t('continue')}
            </Button>
            <Button type="button" variant="outline" className="btn-minimal w-full" onClick={handleSignOut}>
              {t('logout')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
