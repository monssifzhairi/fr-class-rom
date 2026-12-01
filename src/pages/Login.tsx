import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, User, Lock, Eye, EyeOff, ShieldCheck, Smartphone, Clock3, AlertCircle } from 'lucide-react';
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
    <div className="flex min-h-dvh bg-surface-2 dark:bg-night">
      {/* Brand panel (desktop) */}
      <div className="relative hidden w-[46%] overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-violet-700 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-white/10 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-amber-400/20 blur-3xl"
          aria-hidden
        />
        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur">
            <GraduationCap className="h-7 w-7" aria-hidden />
          </div>
          <div>
            <p className="font-display text-xl font-extrabold tracking-tight text-white">MONSSIF</p>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-200">Classroom</p>
          </div>
        </div>

        <div className="relative">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-200">{t('tagline')}</p>
          <h1 className="mt-4 font-display text-5xl font-extrabold leading-[1.05] tracking-tight text-white">
            {t('heroTitle')}
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-brand-100">{t('heroText')}</p>

          <div className="mt-10 flex flex-col gap-4">
            {[
              { icon: ShieldCheck, title: t('feature1Title'), text: t('feature1Text') },
              { icon: Clock3, title: t('feature2Title'), text: t('feature2Text') },
              { icon: Smartphone, title: t('feature3Title'), text: t('feature3Text') },
            ].map((f) => (
              <div key={f.title} className="flex gap-4 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                  <f.icon className="h-6 w-6" aria-hidden />
                </div>
                <div>
                  <p className="font-display font-bold text-white">{f.title}</p>
                  <p className="mt-0.5 text-sm text-brand-100">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-sm text-brand-200">© {new Date().getFullYear()} MONSSIF CLASSROOM</p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between px-5 py-4 sm:px-10">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white">
              <GraduationCap className="h-6 w-6" aria-hidden />
            </div>
            <div>
              <p className="font-display text-sm font-extrabold leading-tight text-ink dark:text-white">MONSSIF</p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">
                Classroom
              </p>
            </div>
          </div>
          <div className="ms-auto flex items-center gap-1.5">
            <button
              onClick={() => setLang(lang === 'fr' ? 'ar' : 'fr')}
              className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-night-3"
              aria-label={t('language')}
            >
              <span className={lang === 'fr' ? 'text-brand-600 dark:text-brand-400' : ''}>FR</span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className={lang === 'ar' ? 'text-brand-600 dark:text-brand-400' : ''}>ع</span>
            </button>
            <button
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-night-3"
              aria-label={t('toggleTheme')}
            >
              {theme === 'dark' ? (
                <span className="text-lg" aria-hidden>☀️</span>
              ) : (
                <span className="text-lg" aria-hidden>🌙</span>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md animate-fade-up">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-400">
              {t('tagline')}
            </p>
            <h2 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-ink dark:text-white">
              {t('loginTitle')}
            </h2>
            <p className="mt-2 text-slate-500 dark:text-slate-400">{t('loginSubtitle')}</p>

            {!isSupabaseConfigured && (
              <div className="mt-6 flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                <AlertCircle className="h-5 w-5 shrink-0" aria-hidden />
                <p>{t('configurationText')}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
              <div className="relative">
                <User className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  label={t('username')}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t('usernamePlaceholder')}
                  autoComplete="username"
                  className="ps-11"
                  disabled={!isSupabaseConfigured}
                />
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
                <Input
                  label={t('password')}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="ps-11 pe-11"
                  disabled={!isSupabaseConfigured}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute end-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
                </button>
              </div>

              {error && (
                <p className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden /> {error}
                </p>
              )}

              <Button type="submit" size="lg" loading={loading} disabled={!isSupabaseConfigured} className="mt-2 w-full">
                {t('login')}
              </Button>

              <p className="text-center text-sm text-slate-500 dark:text-slate-400">{t('demoHint')}</p>
              <p className="text-center text-xs text-slate-400 dark:text-slate-500">{t('forgotPassword')}</p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
