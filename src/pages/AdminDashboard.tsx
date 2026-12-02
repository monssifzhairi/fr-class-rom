import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileText,
  ClipboardCheck,
  HardDrive,
  UserCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button, ErrorState, LoadingState, useToasts, Toasts, TallyStrip, PageHeader } from '@/components/ui';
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
  const storageSub = `${fileCount} ${fileCount === 1 ? t('fileSingular') : t('filesLower')}`;

  const roles = ['admin', 'teacher', 'student'] as const;

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="flex flex-col gap-6">
      <Toasts toasts={toasts} />

      {/* Page header — editorial */}
      <PageHeader
        title={`${t('admin')} · ${t('dashboard')}`}
        subtitle={t('overview')}
      />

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
        <p className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary">
          {t('usersByRole')}
        </p>
        <div className="flex gap-2">
          {roles.map((role) => (
            <div
              key={role}
              className="flex items-center gap-2 rounded-lg border border-border/60 bg-surface px-3 py-2 hover:bg-surface-alt transition-colors"
            >
              <UserCircle className="h-4 w-4 text-primary" aria-hidden />
              <span className="text-sm font-medium text-foreground">{t(role as 'admin' | 'teacher' | 'student')}</span>
              <span className="font-display text-sm font-extrabold text-foreground tabular-nums">
                {byRole(role)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Recent activity — editorial timeline */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary">
            {t('recentActivity')}
          </p>
        </div>

        {audit.length === 0 ? (
          <div className="rounded-lg border border-border/60 bg-surface p-4 text-center">
            <p className="text-[10px] text-text-tertiary">{t('emptyStateText')}</p>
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
                  <span className="shrink-0 text-[9px] font-bold text-text-tertiary whitespace-nowrap">
                    {formatDate(log.created_at, true)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-text-tertiary">
                      {log.action}
                    </p>
                    <p className="truncate text-sm font-semibold text-foreground">
                      {log.target_type ?? ''}{log.target_id ? ` · ${log.target_id.slice(0, 8)}…` : ''}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Bottom actions — create assignment only; audit is in the sidebar */}
      <div className="mt-3 flex items-center gap-2 pt-3 border-t border-border/60">
        <Link to="/assignments">
          <Button variant="outline" size="sm" className="btn-minimal">
            <FileText className="h-3.5 w-3.5" aria-hidden /> {t('createAssignment')}
          </Button>
        </Link>
      </div>
    </div>
  );
}
