import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileText,
  ClipboardCheck,
  HardDrive,
  ArrowRight,
  UserCircle,
  ScrollText,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button, ErrorState, LoadingState, useToasts, Toasts, TallyStrip } from '@/components/ui';
import { formatBytes, formatDate } from '@/lib/constants';
import type { AuditLog, Profile } from '@/lib/types';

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

  const userSub = `${byRole('student')} ${t('studentLower')} · ${byRole('teacher')} ${t('teacherLower')}`;
  const storageSub = `${fileCount} ${t('filesLower')}`;

  const roles = ['admin', 'teacher', 'student'] as const;

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-6">
      <Toasts toasts={toasts} />

      {/* Compact editorial page header */}
      <div className="border-b border-border/60 pb-3 mb-1">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div className="flex flex-col gap-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {t('dashboard')}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {t('admin')} · {t('dashboard')}
            </h1>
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
      </div>

      {/* Tally Strip — compact stat strip, real data only */}
      <TallyStrip
        items={[
          { label: t('users'), value: profiles.length, sub: userSub, icon: <Users className="h-4 w-4" aria-hidden />, tone: 'default' },
          { label: t('totalAssignments'), value: assignmentCount, sub: t('openAssignmentsSub'), icon: <FileText className="h-4 w-4" aria-hidden />, tone: 'default' },
          { label: t('totalSubmissions'), value: submissionCount, sub: t('totalSubmissionsLower'), icon: <ClipboardCheck className="h-4 w-4" aria-hidden />, tone: 'success' },
          { label: t('storageUsed'), value: formatBytes(storageBytes), sub: storageSub, icon: <HardDrive className="h-4 w-4" aria-hidden />, tone: 'warning' },
        ]}
      />

      {/* Role distribution — compact elegant strip */}
      <section className="flex flex-col gap-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {t('usersByRole')}
        </p>
        <div className="flex gap-2">
          {roles.map((role) => (
            <div
              key={role}
              className="flex items-center gap-2 rounded-lg border border-border/60 bg-secondary/40 px-3 py-2"
            >
              <UserCircle className="h-4 w-4 text-primary" aria-hidden />
              <span className="text-sm font-medium text-foreground">{t(role as 'admin' | 'teacher' | 'student')}</span>
              <span className="font-display text-sm font-extrabold text-accent-foreground tabular-nums">
                {byRole(role)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Recent activity — editorial timeline */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {t('recentActivity')}
          </p>
          <Link to="/audit" className="text-sm font-semibold text-foreground hover:text-primary transition-colors">
            {t('viewDetails')} <ArrowRight className="ps-1 h-3 w-3" aria-hidden />
          </Link>
        </div>

        {audit.length === 0 ? (
          <div className="rounded-lg border border-border/60 bg-secondary/40 p-4 text-center">
            <p className="text-[10px] text-muted-foreground">{t('emptyStateText')}</p>
          </div>
        ) : (
          <ul className="relative space-y-2">
            {audit.map((log, i) => (
              <li
                key={log.id}
                className={`relative ps-8 py-2 ${audit.length - 1 === i ? 'pb-1' : ''}`}
              >
                <span
                  className="absolute top-3 start-0 h-2 w-2 rounded-full bg-primary"
                  aria-hidden
                />
                <div className="flex items-end gap-2">
                  <span className="shrink-0 text-[9px] font-bold text-muted-foreground whitespace-nowrap">
                    {formatDate(log.created_at, true)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {log.action}
                    </p>
                    <p className="truncate text-sm font-semibold text-foreground" dir="auto">
                      {log.target_type ?? ''}{log.target_id ? ` · ${log.target_id.slice(0, 8)}…` : ''}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Bottom actions */}
      <div className="mt-2 flex items-center gap-2 pt-3 border-t border-border/60">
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