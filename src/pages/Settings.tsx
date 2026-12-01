import { useState, type FormEvent } from 'react';
import { User, Lock, Sun, Moon, MonitorSmartphone, Save, Eye, EyeOff, AlertCircle, Palette, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme, type ColorIdentity, type Theme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/lib/supabase';
import { Button, Card, CardHeader, CardTitle, Input, useToasts, Toasts } from '@/components/ui';
import { cn } from '@/lib/utils';

type ThemeCard = {
  id: ColorIdentity;
  name: string;
  description: string;
  accent: string;
  bg: string;
  previewColor: string;
};

const THEME_CARDS: ThemeCard[] = [
  {
    id: 'graphite',
    name: 'Graphite & Champagne',
    description: 'Identité officielle MONSSIF — luxe éditorial',
    accent: '#C7B99F',
    bg: '#191919',
    previewColor: '#C7B99F',
  },
  {
    id: 'emerald',
    name: 'Emerald & Ivory',
    description: 'Alternative calme et naturelle',
    accent: '#477A62',
    bg: '#14251F',
    previewColor: '#477A62',
  },
];

const THEME_MODES: { value: Theme; label: string; icon: React.ReactNode }[] = [
  { value: 'light', label: 'Clair', icon: <Sun className="h-4 w-4" aria-hidden /> },
  { value: 'dark', label: 'Sombre', icon: <Moon className="h-4 w-4" aria-hidden /> },
  { value: 'system', label: 'Système', icon: <MonitorSmartphone className="h-4 w-4" aria-hidden /> },
];

export function Settings() {
  const { profile, changePassword, refreshProfile } = useAuth();
  const { colorIdentity, theme, setTheme, setColorIdentity } = useTheme();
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

  return (
    <div className="flex flex-col gap-5">
      <Toasts toasts={toasts} />

      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {t('settings')}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('accountSettings')}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Account */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4 text-primary" aria-hidden /> {t('account')}
            </CardTitle>
          </CardHeader>
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-3 px-5 pb-5">
            <div className="flex items-center gap-3 rounded-xl bg-secondary p-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                {(profile?.display_name ?? '?').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-bold text-foreground tracking-tight" dir="auto">{profile?.display_name}</p>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wider">
                  @{profile?.username} · {t(profile?.role as 'admin' | 'teacher' | 'student')}
                </p>
              </div>
            </div>
            <Input label={t('displayName')} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            <Input label={t('username')} value={profile?.username ?? ''} disabled hint={t('usernameCannotChange')} />
            <Button type="submit" loading={savingProfile} className="self-start">
              <Save className="h-3.5 w-3.5" aria-hidden /> {t('save')}
            </Button>
          </form>
        </Card>

        {/* Security */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" aria-hidden /> {t('security')}
            </CardTitle>
          </CardHeader>
          <form onSubmit={handleChangePassword} className="flex flex-col gap-3 px-5 pb-5">
            <div className="relative">
              <Input
                label={t('newPassword')}
                type={show ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('newPasswordPlaceholder')}
                autoComplete="new-password"
                className="pe-10"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/50"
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
            {error && (
              <p className="flex items-center gap-1.5 rounded-xl bg-destructive/5 p-2.5 text-sm font-medium text-destructive" role="alert">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
              </p>
            )}
            <Button type="submit" loading={changing} className="self-start">
              <Lock className="h-3.5 w-3.5" aria-hidden /> {t('changePassword')}
            </Button>
          </form>
        </Card>

        {/* Appearance */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" aria-hidden /> {t('preferences')}
            </CardTitle>
          </CardHeader>
          <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold text-foreground">{t('colorIdentity')}</p>
              <div className="grid gap-3">
                {THEME_CARDS.map((card) => (
                  <button
                    key={card.id}
                    onClick={() => setColorIdentity(card.id)}
                    aria-pressed={colorIdentity === card.id}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border-2 p-3 transition-colors',
                      colorIdentity === card.id
                        ? `border-${card.accent.replace('#', '')} bg-${card.accent.replace('#', '')}/10 text-foreground`
                        : 'border-border text-muted-foreground hover:bg-accent/50',
                    )}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background">
                      <div className="h-4 w-4 rounded-full" style={{ backgroundColor: card.accent }} />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{card.name}</p>
                      <p className="text-[10px] text-muted-foreground">{card.description}</p>
                    </div>
                    {colorIdentity === card.id && (
                      <div className="h-5 w-5 shrink-0 rounded-full bg-primary text-primary-foreground">
                        <CheckCircle2 className="h-3 w-3" aria-hidden />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-foreground">{t('appearanceMode')}</p>
              <div className="grid grid-cols-3 gap-2">
                {THEME_MODES.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setTheme(opt.value)}
                    aria-pressed={theme === opt.value}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-xl border-2 px-3 py-2.5 text-xs font-semibold transition-colors',
                      theme === opt.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground hover:bg-accent/50',
                    )}
                  >
                    {opt.icon}
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-span-2">
              <p className="mb-2 text-sm font-semibold text-foreground">{t('language')}</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setLang('fr')}
                  aria-pressed={lang === 'fr'}
                  className={cn(
                    'rounded-xl border-2 px-3 py-2.5 text-xs font-semibold transition-colors',
                    lang === 'fr'
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted-foreground hover:bg-accent/50',
                  )}
                >
                  Français
                </button>
                <button
                  onClick={() => setLang('ar')}
                  aria-pressed={lang === 'ar'}
                  className={cn(
                    'rounded-xl border-2 px-3 py-2.5 text-xs font-semibold transition-colors',
                    lang === 'ar'
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted-foreground hover:bg-accent/50',
                  )}
                >
                  العربية
                </button>
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                {lang === 'ar' ? 'سيتم التبديل إلى الاتجاه من اليمين إلى اليسار (RTL).' : 'L’interface passera en RTL pour l’arabe.'}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
