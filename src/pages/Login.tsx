import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, User, Lock, Eye, EyeOff, AlertCircle, Sun, Moon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { Button, Input } from '../components/ui';
import { isSupabaseConfigured } from '../lib/supabase';

export function Login() {
  const { signIn } = useAuth();
  const { lang, setLang, t } = useLanguage();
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

  return (
    <div className="flex min-h-dvh bg-background">
      {/* Brand panel (desktop) */}
      <div className="hidden w-[42%] overflow-hidden bg-primary lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div className="relative flex items-center gap-2">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-foreground text-primary">
            <GraduationCap className="h-6 w-6" aria-hidden />
          </div>
          <div>
            <p className="font-display text-sm font-bold leading-tight tracking-tight text-primary-foreground">
              MONSSIF
            </p>
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-primary-foreground/90">
              Classroom
            </p>
          </div>
        </div>

        <div className="mt-16 relative">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground/90">
            {t('tagline')}
          </p>
          <h1 className="mt-3 font-display text-5xl font-bold leading-[1.02] tracking-tight text-primary-foreground">
            {t('heroTitle')}
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-primary-foreground/90">
            {t('heroText')}
          </p>

          <div className="mt-10 flex flex-col gap-3">
            {[
              { icon: AlertCircle, title: t('feature1Title'), text: t('feature1Text') },
              { icon: AlertCircle, title: t('feature2Title'), text: t('feature2Text') },
              { icon: AlertCircle, title: t('feature3Title'), text: t('feature3Text') },
            ].map((f) => (
              <div key={f.title} className="flex gap-3 rounded-xl bg-primary-foreground/10 p-3 border border-primary-foreground/20">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-foreground text-primary">
                  <f.icon className="h-5 w-5" aria-hidden />
                </div>
                <div>
                  <p className="font-display font-semibold text-primary-foreground">{f.title}</p>
                  <p className="mt-0.5 text-sm text-primary-foreground/90">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-primary-foreground/70 mt-auto">
          © {currentYear} MONSSIF CLASSROOM
        </p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between px-5 py-4 sm:px-10">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <p className="font-display text-sm font-bold leading-tight text-foreground">
                MONSSIF
              </p>
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-primary">
                Classroom
              </p>
            </div>
          </div>
          <div className="ms-auto flex items-center gap-1.5">
            <button
              onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}
              className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-accent/50"
              aria-label={t('language')}
            >
              <span className={lang === 'fr' ? 'text-primary' : ''}>FR</span>
              <span className="text-muted-foreground">/</span>
              <span className={lang === 'ar' ? 'text-primary' : ''}>ع</span>
            </button>
            <button
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground hover:bg-accent/50"
              aria-label={t('toggleTheme')}
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
          <div className="w-full max-w-md animate-fade-up">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">
              {t('tagline')}
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground">
              {t('loginTitle')}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t('loginSubtitle')}
            </p>

            {!isSupabaseConfigured && (
              <div className="mt-6 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm font-medium text-warning-foreground">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />
                <p>{t('configurationText')}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-3">
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  label={t('username')}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t('usernamePlaceholder')}
                  autoComplete="username"
                  className="pl-10"
                  disabled={!isSupabaseConfigured}
                />
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  label={t('password')}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="pl-10 pr-10"
                  disabled={!isSupabaseConfigured}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/50"
                  aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
              </div>

              {error && (
                <p className="flex items-center gap-1.5 rounded-xl bg-destructive/5 p-2.5 text-sm font-medium text-destructive-foreground" role="alert">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
                </p>
              )}

              <Button type="submit" size="lg" loading={loading} disabled={!isSupabaseConfigured} className="mt-1 w-full">
                {t('login')}
              </Button>

              <p className="mt-3 text-center text-sm text-muted-foreground">
                {t('demoHint')}
              </p>
              <p className="text-center text-[10px] text-muted-foreground">
                {t('forgotPassword')}
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
