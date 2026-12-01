import { useCallback, useEffect, useState } from 'react';
import {
  Users,
  FileText,
  HardDrive,
  ClipboardCheck,
  Save,
  ShieldCheck,
  GraduationCap,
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
  SectionHeader,
  Chevron,
  useToasts,
  Toasts,
} from '../components/ui';
import { ALLOWED_EXTENSIONS, formatBytes, formatDate } from '../lib/constants';
import type { AuditLog, Profile } from '../lib/types';
import { cn } from '../lib/utils';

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

  useEffect(() => { void load(); }, [load]);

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
    <div className="flex flex-col gap-4">
      <Toasts toasts={toasts} />

      <section className="overflow-hidden rounded-2xl border border-accent-200/50 bg-gradient-to-br from-accent-600 via-accent-700 to-accent-900 p-5 text-white shadow-lg shadow-accent-600/20 sm:p-7">
        <div className="flex items-center gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent-100/80">{t('tagline')}</p>
        </div>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t('admin')} · {t('dashboard')}
        </h1>
        <p className="mt-2 max-w-md text-accent-100/90">
          {profiles.length} {t('users').toLowerCase()} · {submissionCount} {t('totalSubmissions').toLowerCase()} · {formatBytes(storageBytes)}
        </p>
      </section>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-4 w-4" aria-hidden />}
          label={t('users')}
          value={String(profiles.length)}
          sub={`${byRole('student')} {t('student').toLowerCase()} · ${byRole('teacher')} {t('teacher').toLowerCase()}`}
          accent="text-accent-600"
        />
        <StatCard
          icon={<FileText className="h-4 w-4" aria-hidden />}
          label={t('totalAssignments')}
          value={String(assignmentCount)}
          accent="text-violet-600"
        />
        <StatCard
          icon={<ClipboardCheck className="h-4 w-4" aria-hidden />}
          label={t('totalSubmissions')}
          value={String(submissionCount)}
          accent="text-emerald-600"
        />
        <StatCard
          icon={<HardDrive className="h-4 w-4" aria-hidden />}
          label={t('storageUsed')}
          value={formatBytes(storageBytes)}
          sub={`${fileCount} {t('fileCount')}`}
          accent="text-warning"
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {/* Platform settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent-600 dark:text-accent-400" aria-hidden />
              {t('settings')}
            </CardTitle>
          </CardHeader>
          <div className="flex flex-col gap-3 px-5 pb-5">
            <Input
              label={t('maxFileSize')}
              type="number"
              min={1}
              max={500}
              value={maxSize}
              onChange={(e) => setMaxSize(Number(e.target.value))}
              hint={t('maxFileSizeHint')}
            />
            <div>
              <p className="mb-2 text-sm font-semibold text-ink-2 dark:text-ink-inverse-2">{t('allowedExtensions')}</p>
              <div className="flex flex-wrap gap-1.5">
                {ALLOWED_EXTENSIONS.map((ext) => (
                  <button
                    key={ext}
                    type="button"
                    onClick={() => toggleExtension(ext)}
                    aria-pressed={extensions.includes(ext)}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors border',
                      extensions.includes(ext)
                        ? 'bg-accent-600 text-white border-accent-600'
                        : 'bg-base-2 text-ink-3 border-base-line hover:bg-base-3 dark:bg-inverse-3 dark:text-ink-inverse-2 dark:border-inverse-line dark:hover:bg-inverse-hover',
                    )}
                  >
                    .{ext}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-ink-2 dark:text-ink-inverse-2">
              <input
                type="checkbox"
                checked={uploadEnabled}
                onChange={(e) => setUploadEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-base-line accent-accent-600"
              />
              {t('uploadEnabled')}
            </label>
            <Button onClick={() => void handleSaveSettings()} loading={saving} className="self-start">
              <Save className="h-3.5 w-3.5" aria-hidden /> {t('save')}
            </Button>
          </div>
        </Card>

        {/* Recent audit */}
        <Card>
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <SectionHeader title={t('recentActivity')} />
            <Link to="/audit">
              <Button variant="ghost" size="sm">
                {t('viewDetails')} <Chevron direction="right" />
              </Button>
            </Link>
          </div>
          {audit.length === 0 ? (
            <EmptyState title={t('emptyStateTitle')} text={t('emptyStateText')} />
          ) : (
            <ul className="divide-y divide-base-line dark:divide-inverse-line">
              {audit.map((log) => (
                <li key={log.id} className="flex items-center gap-2.5 px-5 py-2.5">
                  <Badge tone="neutral">{log.action}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] text-ink-3 dark:text-ink-inverse-2">
                      {log.target_type ?? ''} {log.target_id ? `· ${log.target_id.slice(0, 8)}…` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-ink-3 dark:text-ink-inverse-2">{formatDate(log.created_at, true)}</span>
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
        <div className="grid gap-2 px-5 pb-5 sm:grid-cols-3">
          {(['admin', 'teacher', 'student'] as const).map((role) => (
            <div key={role} className="flex items-center gap-2.5 rounded-lg bg-base-2 p-3 dark:bg-inverse-3">
              <GraduationCap className="h-4 w-4 text-accent-600 dark:text-accent-400" aria-hidden />
              <div>
                <p className="font-display text-xl font-extrabold text-ink dark:text-ink-inverse">{byRole(role)}</p>
                <p className="text-[10px] text-ink-3 dark:text-ink-inverse-2 uppercase tracking-wider">{t(role)}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link to="/users">
          <Button>
            <Users className="h-3.5 w-3.5" aria-hidden /> {t('createUser')}
          </Button>
        </Link>
        <Link to="/classes">
          <Button variant="outline">
            <GraduationCap className="h-3.5 w-3.5" aria-hidden /> {t('newClass')}
          </Button>
        </Link>
        <Link to="/assignments">
          <Button variant="outline">
            <FileText className="h-3.5 w-3.5" aria-hidden /> {t('createAssignment')}
          </Button>
        </Link>
      </div>
    </div>
  );
}

