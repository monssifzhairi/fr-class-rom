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
    <div className="cinematic-bg min-h-dvh text-foreground">
      <div className="flex min-h-dvh flex-col items-center justify-center px-4">
        {/* Brand wordmark */}
        <div className="flex flex-col items-center gap-2 mb-12">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
            <User className="h-7 w-7" aria-hidden />
          </div>
          <div className="text-center">
            <p className="cinematic-wordmark text-5xl font-extrabold tracking-tighter text-foreground">
              MONSSIF
            </p>
            <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
              Classroom
            </p>
            <p className="text-[10px] font-medium tracking-[0.15em] text-muted-foreground/70 uppercase">
              MONSSIF // DIGITAL LAB
            </p>
          </div>
        </div>

        {/* Form card */}
        <div className="w-full max-w-md space-y-6 animate-fade-up">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            {t('tagline')}
          </p>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
            {t('loginTitle')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t('loginSubtitle')}
          </p>

          {!isSupabaseConfigured && (
            <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm font-medium text-warning-foreground">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
              <p>{t('configurationText')}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="relative">
              <User className="pointer-events-none absolute ps-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                label={t('username')}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t('usernamePlaceholder')}
                autoComplete="username"
                className="ps-10"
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
                className="ps-10 pe-10"
                disabled={!isSupabaseConfigured}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute pe-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/50"
                aria-label={showPassword ? t('hidePassword') : t('showPassword')}
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
              </button>
            </div>

            {error && (
              <p className="flex items-center gap-1.5 rounded-lg bg-destructive/5 p-2.5 text-sm font-medium text-destructive" role="alert">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
              </p>
            )}

            <Button type="submit" size="lg" loading={loading} disabled={!isSupabaseConfigured} className="w-full">
              {t('login')}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/demo')}
              className="w-full"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> <Play className="h-3.5 w-3.5" aria-hidden /> {t('demoPreview')}
            </Button>

            <p className="mt-2 text-center text-sm text-muted-foreground">
              {t('demoHint')}
            </p>
            <p className="text-center text-[10px] text-muted-foreground">
              {t('forgotPassword')}
            </p>
          </form>
        </div>

        {/* Controls — theme only, no language */}
        <div className="absolute top-4 right-4 flex items-center gap-1.5">
          <button
            onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-accent/50"
            aria-label={t('toggleTheme')}
            title={`${t('theme')} : ${t(theme as 'light' | 'dark' | 'system')}`}
          >
            {themeIcon}
          </button>
        </div>

        <p className="mt-8 text-xs text-muted-foreground/70">
          © {currentYear} MONSSIF CLASSROOM
        </p>
      </div>
    </div>
  );
}
