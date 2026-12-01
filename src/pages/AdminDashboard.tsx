import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileText,
  ClipboardCheck,
  HardDrive,
  ArrowRight,
  Calendar,
  UserCircle,
  ScrollText,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button, EmptyState, ErrorState, LoadingState, useToasts, Toasts } from '@/components/ui';
import { formatBytes, formatDate } from '@/lib/constants';
import type { AuditLog, Profile } from '@/lib/types';
import { cn } from '@/lib/utils';

export function AdminDashboard() {
  const { t } = useLanguage();
  const { toasts } = useToasts();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [submissionCount, setSubmissionCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [storageBytes, setStorageBytes] = useState(0);
  const [fileCount, setFileCount] = useState(0);
  const [audit, setAudit] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [{ data: pData, error: pError }, { data: sData }, { data: aData }, { data: fData }, { data: logData }] =
        await Promise.all([
          supabase.from('profiles').select('*').order('created_at', { ascending: false }),
          supabase.from('submissions').select('id'),
          supabase.from('assignments').select('id'),
          supabase.from('submission_files').select('file_size'),
          supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(10),
        ]);
      if (pError) throw new Error(pError.message);
      setProfiles((pData ?? []) as Profile[]);
      setSubmissionCount((sData ?? []).length);
      setAssignmentCount((aData ?? []).length);
      const sizes = ((fData ?? []) as { file_size: number }[]).map((f) => f.file_size);
      setStorageBytes(sizes.reduce((a, b) => a + b, 0));
      setFileCount(sizes.length);
      setAudit((logData ?? []) as AuditLog[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(); }, [load]);

  const byRole = (role: string) => profiles.filter((p) => p.role === role).length;

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-5">
      <Toasts toasts={toasts} />

      {/* Compact page header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border/60 pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{t('dashboard')}</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground">{t('admin')} · {t('dashboard')}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/users">
            <Button size="sm">
              <Users className="h-3.5 w-3.5" aria-hidden /> {t('users')}
            </Button>
          </Link>
          <Link to="/classes">
            <Button variant="outline" size="sm">
              <UserCircle className="h-3.5 w-3.5" aria-hidden /> {t('newClass')}
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats row — compact, minimal */}
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat chip label={t('users')} value={String(profiles.length)} sub={`${byRole('student')} {t('studentLower')} · ${byRole('teacher')} {t('teacherLower')}`} icon={<Users className="h-4 w-4" aria-hidden />} />
        <Stat chip label={t('totalAssignments')} value={String(assignmentCount)} sub={t('openAssignmentsSub')} icon={<FileText className="h-4 w-4" aria-hidden />} />
        <Stat chip label={t('totalSubmissions')} value={String(submissionCount)} sub={t('totalSubmissionsLower')} icon={<ClipboardCheck className="h-4 w-4" aria-hidden />} />
        <Stat chip label={t('storageUsed')} value={formatBytes(storageBytes)} sub={`${fileCount} {t('filesLower')}`} icon={<HardDrive className="h-4 w-4" aria-hidden />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent activity — compact timeline */}
        <section className="lg:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2 mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">{t('recentActivity')}</p>
              <Link to="/audit" className="text-sm font-semibold text-foreground hover:text-primary transition-colors">
                {t('viewDetails')} <ArrowRight className="ml-1 h-3 w-3" aria-hidden />
              </Link>
            </div>
          </div>

          {audit.length === 0 ? (
            <EmptyState title={t('emptyStateTitle')} text={t('emptyStateText')} />
          ) : (
            <ul className="divide-y divide-border/60">
              {audit.map((log) => (
                <li key={log.id} className="flex items-center gap-3 px-3 py-3.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[9px] font-bold text-muted-foreground">
                    <Calendar className="h-3 w-3" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{log.action}</p>
                    <p className="truncate text-sm font-semibold text-foreground" dir="auto">
                      {log.target_type ?? ''}{log.target_id ? ` · ${log.target_id.slice(0, 8)}…` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-muted-foreground">{formatDate(log.created_at, true)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Users by role — compact chips */}
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground mb-3">{t('usersByRole')}</p>
          <div className="grid gap-2">
            {(['admin', 'teacher', 'student'] as const).map((role) => (
              <div
                key={role}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-secondary/50 p-3"
              >
                <div className="flex items-center gap-2">
                  <UserCircle className="h-4 w-4 text-primary" aria-hidden />
                  <p className="text-sm font-medium text-foreground">{t(role as 'admin' | 'teacher' | 'student')}</p>
                </div>
                <p className="font-display text-xl font-extrabold tracking-tight text-foreground">{byRole(role)}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="flex items-center gap-2 pt-4 border-t border-border/60">
        <Link to="/assignments">
          <Button variant="outline" size="sm">
            <FileText className="h-3.5 w-3.5" aria-hidden /> {t('createAssignment')}
          </Button>
        </Link>
        <Link to="/audit">
          <Button variant="ghost" size="sm">
            <ScrollText className="h-3.5 w-3.5" aria-hidden /> {t('audit')}
          </Button>
        </Link>
      </div>
    </div>
  );
}

function Stat({
  chip,
  label,
  value,
  sub,
  icon,
}: {
  chip?: boolean;
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
}) {
  return (
    <div className={cn('flex flex-col gap-1.5 rounded-xl border border-border/60 bg-secondary/50 p-3', chip && 'h-12 flex items-center justify-between')}>
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      </div>
      <div>
        <p className="font-display text-sm font-bold text-foreground">{value}</p>
        {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

