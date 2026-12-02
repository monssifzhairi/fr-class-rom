import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Eye, EyeOff, AlertCircle, Sun, MonitorSmartphone, ShieldCheck, Play } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { Button, Input } from '@/components/ui';
import { isSupabaseConfigured } from '@/lib/supabase';

export function Login() {
  const { signIn } = useAuth();
  const { t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentYear] = useState<number>(() => new Date().getFullYear());

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('Veuillez saisir votre identifiant et votre mot de passe.');
      return;
    }
    setLoading(true);
    const { error: signInError } = await signIn(username, password);
    setLoading(false);
    if (signInError) {
      setError(signInError);
      return;
    }
    navigate('/dashboard', { replace: true });
  };

  const themeIcon =
    theme === 'system' ? (
      <MonitorSmartphone className="h-5 w-5" aria-hidden />
    ) : (
      <Sun className="h-5 w-5" aria-hidden />
    );

  return (
    <div className="bg-surface min-h-dvh text-foreground">
      <div className="flex min-h-dvh flex-col items-center justify-start px-6 py-12 sm:py-16">
        {/* Brand wordmark — top-left editorial position */}
        <div className="flex w-full flex-col items-start justify-start gap-2 mb-8">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/20">
            <span className="text-[10px] font-display font-black tracking-tighter">
              M
            </span>
          </div>
          <div className="flex flex-col items-start gap-0.5">
            <p className="font-display text-xs font-bold leading-tight tracking-tight text-foreground uppercase tracking-widest">
              monssif
            </p>
            <p className="text-[8px] font-bold uppercase tracking-[0.25em] text-primary">
              atelier
            </p>
          </div>
        </div>

        {/* Form card — editorial, hairline surface */}
        <div className="w-full max-w-md space-y-6 animate-slide-up">
          <div className="flex flex-col gap-1.5">
            <p className="text-[9px] font-bold uppercase tracking-widest text-tertiary">
              {t('tagline')}
            </p>
            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t('loginTitle')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('loginSubtitle')}</p>
          </div>

          {!isSupabaseConfigured && (
            <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm font-medium text-warning-foreground">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
              <p>{t('configurationText')}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="relative">
              <User className="pointer-events-none absolute ps-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                label={t('username')}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t('usernamePlaceholder')}
                autoComplete="username"
                className="ps-10 input-hair"
                disabled={!isSupabaseConfigured}
              />
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute ps-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                label={t('password')}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="ps-10 pe-10 input-hair"
                disabled={!isSupabaseConfigured}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute pe-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-alt"
                aria-label={showPassword ? t('hidePassword') : t('showPassword')}
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              </button>
            </div>

            {error && (
              <p className="flex items-center gap-1.5 rounded-lg border border-destructive/20 bg-destructive/5 p-2.5 text-sm font-medium text-destructive" role="alert">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
              </p>
            )}

            <Button type="submit" size="lg" loading={loading} disabled={!isSupabaseConfigured} className="w-full btn-primary-soft">
              {t('login')}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/demo')}
              className="w-full btn-minimal"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> <Play className="h-3.5 w-3.5" aria-hidden /> {t('demoPreview')}
            </Button>

            <p className="mt-2 text-center text-xs text-muted-foreground">{t('demoHint')}</p>
            <p className="text-center text-[10px] text-muted-foreground">{t('forgotPassword')}</p>
          </form>
        </div>

        {/* Controls — theme only */}
        <div className="absolute top-4 right-4 flex items-center gap-1.5">
          <button
            onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-surface-alt"
            aria-label={t('toggleTheme')}
            title={`${t('theme')} : ${t(theme as 'light' | 'dark' | 'system')}`}
          >
            {themeIcon}
          </button>
        </div>

        <p className="mt-auto text-[10px] text-muted-foreground/60 pb-4">
          © {currentYear} MONSSIF CLASSROOM
        </p>
      </div>
    </div>
  );
}
