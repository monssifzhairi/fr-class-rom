import { useCallback, useEffect, useState } from 'react';
import {
  Users,
  GraduationCap,
  FileText,
  HardDrive,
  ClipboardCheck,
  Save,
  ScrollText,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useLanguage } from '../contexts/LanguageContext';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  StatCard,
  useToasts,
  Toasts,
} from '../components/ui';
import { ALLOWED_EXTENSIONS, formatBytes, formatDate } from '../lib/constants';
import type { AuditLog, Profile } from '../lib/types';

export function AdminDashboard() {
  const { t } = useLanguage();
  const { toasts, push } = useToasts();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [submissionCount, setSubmissionCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [storageBytes, setStorageBytes] = useState(0);
  const [fileCount, setFileCount] = useState(0);
  const [audit, setAudit] = useState<AuditLog[]>([]);
  const [maxSize, setMaxSize] = useState(50);
  const [extensions, setExtensions] = useState<string[]>([...ALLOWED_EXTENSIONS]);
  const [uploadEnabled, setUploadEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data: pData, error: pError }, { data: sData }, { data: aData }, { data: fData }, { data: logData }, { data: settingsData }] =
        await Promise.all([
          supabase.from('profiles').select('*').order('created_at', { ascending: false }),
          supabase.from('submissions').select('id'),
          supabase.from('assignments').select('id'),
          supabase.from('submission_files').select('file_size'),
          supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(8),
          supabase.from('app_settings').select('*'),
        ]);
      if (pError) throw new Error(pError.message);
      setProfiles((pData ?? []) as Profile[]);
      setSubmissionCount((sData ?? []).length);
      setAssignmentCount((aData ?? []).length);
      const sizes = ((fData ?? []) as { file_size: number }[]).map((f) => f.file_size);
      setStorageBytes(sizes.reduce((a, b) => a + b, 0));
      setFileCount(sizes.length);
      setAudit((logData ?? []) as AuditLog[]);
      if (settingsData) {
        const map = Object.fromEntries(settingsData.map((s) => [s.key, s.value]));
        setMaxSize(Number(map.max_file_size_mb ?? 50));
        if (Array.isArray(map.allowed_extensions)) setExtensions(map.allowed_extensions);
        setUploadEnabled(map.upload_enabled !== false);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const byRole = (role: string) => profiles.filter((p) => p.role === role).length;

  const toggleExtension = (ext: string) => {
    setExtensions((prev) => (prev.includes(ext) ? prev.filter((e) => e !== ext) : [...prev, ext]));
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const { error: dbError } = await supabase.from('app_settings').upsert([
        { key: 'max_file_size_mb', value: maxSize },
        { key: 'allowed_extensions', value: extensions },
        { key: 'upload_enabled', value: uploadEnabled },
      ]);
      if (dbError) throw new Error(dbError.message);
      push(t('settingsSaved'));
      void load();
    } catch (e) {
      push(e instanceof Error ? e.message : t('errorGeneric'), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-6">
      <Toasts toasts={toasts} />
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-violet-800 via-brand-700 to-brand-600 p-6 text-white shadow-lg shadow-brand-600/20 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-200">{t('tagline')}</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t('admin')} · {t('dashboard')}
        </h1>
        <p className="mt-2 max-w-xl text-brand-100">
          {profiles.length} {t('users').toLowerCase()} · {submissionCount} {t('totalSubmissions').toLowerCase()} · {formatBytes(storageBytes)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-5 w-5" aria-hidden />}
          label={t('users')}
          value={String(profiles.length)}
          sub={`${byRole('student')} ${t('student').toLowerCase()} · ${byRole('teacher')} ${t('teacher').toLowerCase()}`}
          accent="bg-brand-600"
        />
        <StatCard
          icon={<FileText className="h-5 w-5" aria-hidden />}
          label={t('totalAssignments')}
          value={String(assignmentCount)}
          accent="bg-violet-500"
        />
        <StatCard
          icon={<ClipboardCheck className="h-5 w-5" aria-hidden />}
          label={t('totalSubmissions')}
          value={String(submissionCount)}
          accent="bg-emerald-500"
        />
        <StatCard
          icon={<HardDrive className="h-5 w-5" aria-hidden />}
          label={t('storageUsed')}
          value={formatBytes(storageBytes)}
          sub={`${fileCount} ${t('fileCount')}`}
          accent="bg-amber-500"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Platform settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand-600 dark:text-brand-400" aria-hidden />
              {t('settings')}
            </CardTitle>
          </CardHeader>
          <div className="flex flex-col gap-4 px-5 pb-5">
            <Input
              label={t('maxFileSize')}
              type="number"
              min={1}
              max={500}
              value={maxSize}
              onChange={(e) => setMaxSize(Number(e.target.value))}
              hint="Limite globale par fichier (Mo). Les exposés peuvent définir une limite propre."
            />
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{t('allowedExtensions')}</p>
              <div className="flex flex-wrap gap-2">
                {ALLOWED_EXTENSIONS.map((ext) => (
                  <button
                    key={ext}
                    type="button"
                    onClick={() => toggleExtension(ext)}
                    aria-pressed={extensions.includes(ext)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase transition-colors ${
                      extensions.includes(ext)
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-night-3 dark:text-slate-300 dark:hover:bg-slate-700/60'
                    }`}
                  >
                    .{ext}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={uploadEnabled}
                onChange={(e) => setUploadEnabled(e.target.checked)}
                className="h-5 w-5 rounded border-line accent-brand-600"
              />
              {t('uploadEnabled')}
            </label>
            <Button onClick={() => void handleSaveSettings()} loading={saving} className="self-start">
              <Save className="h-4 w-4" aria-hidden /> {t('save')}
            </Button>
          </div>
        </Card>

        {/* Recent audit */}
        <Card>
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink dark:text-white">
              <ScrollText className="h-5 w-5 text-brand-600 dark:text-brand-400" aria-hidden />
              {t('recentActivity')}
            </h2>
            <Link to="/audit">
              <Button variant="ghost" size="sm">
                {t('viewDetails')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
              </Button>
            </Link>
          </div>
          {audit.length === 0 ? (
            <EmptyState title={t('emptyStateTitle')} text={t('emptyStateText')} />
          ) : (
            <ul className="divide-y divide-line dark:divide-night-line">
              {audit.map((log) => (
                <li key={log.id} className="flex items-center gap-3 px-5 py-3">
                  <Badge tone="neutral">{log.action}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {log.target_type ?? ''} {log.target_id ? `· ${log.target_id.slice(0, 8)}…` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{formatDate(log.created_at, true)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Role breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>{t('usersByRole')}</CardTitle>
        </CardHeader>
        <div className="grid gap-3 px-5 pb-5 sm:grid-cols-3">
          {(['admin', 'teacher', 'student'] as const).map((role) => (
            <div key={role} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-4 dark:bg-night-3">
              <GraduationCap className="h-6 w-6 text-brand-600 dark:text-brand-400" aria-hidden />
              <div>
                <p className="font-display text-2xl font-extrabold text-ink dark:text-white">{byRole(role)}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t(role)}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link to="/users">
          <Button>
            <Users className="h-4 w-4" aria-hidden /> {t('createUser')}
          </Button>
        </Link>
        <Link to="/classes">
          <Button variant="outline">
            <GraduationCap className="h-4 w-4" aria-hidden /> {t('newClass')}
          </Button>
        </Link>
        <Link to="/assignments">
          <Button variant="outline">
            <FileText className="h-4 w-4" aria-hidden /> {t('createAssignment')}
          </Button>
        </Link>
      </div>
    </div>
  );
}
