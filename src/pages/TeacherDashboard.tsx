import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  ClipboardCheck,
  AlertTriangle,
  CheckCircle2,
  Users,
  Clock3,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button, EmptyState, ErrorState, LoadingState, SectionHeader, Chevron, TallyStrip, StatusPill } from '@/components/ui';
import { formatDate, isOverdue } from '@/lib/constants';
import type { Assignment, Submission, Profile } from '@/lib/types';

export function TeacherDashboard() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const classId = profile.class_id ?? '';
      const [{ data: aData, error: aError }, { data: sData }, { data: stData }] = await Promise.all([
        supabase.from('assignments').select('*').eq('class_id', classId).order('deadline', { ascending: true, nullsFirst: false }),
        supabase.from('submissions').select('*').order('submitted_at', { ascending: false }),
        supabase.from('profiles').select('*').eq('role', 'student').eq('class_id', classId),
      ]);
      if (aError) throw new Error(aError.message);
      const classAssignments = (aData ?? []) as Assignment[];
      const classAssignmentIds = new Set(classAssignments.map((a) => a.id));
      setAssignments(classAssignments);
      setSubmissions(
        ((sData ?? []) as Submission[]).filter((s) => classAssignmentIds.has(s.assignment_id)),
      );
      setStudents((stData ?? []) as Profile[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [profile, t]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const activeAssignmentIds = new Set(
    assignments.filter((a) => a.is_active).map((a) => a.id),
  );
  const totalExpected = activeAssignmentIds.size * students.length;
  const activeSubmissions = submissions.filter((s) => activeAssignmentIds.has(s.assignment_id));
  const submittedCount = activeSubmissions.length;
  const lateCount = activeSubmissions.filter((s) => s.status === 'late').length;
  const missingCount = Math.max(0, totalExpected - submittedCount);
  const overdueCount = assignments.filter((a) => isOverdue(a.deadline)).length;

  const recent = [...submissions]
    .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime())
    .slice(0, 6);

  const studentName = (id: string) => students.find((s) => s.id === id)?.display_name ?? '—';
  const assignmentTitle = (id: string) => assignments.find((a) => a.id === id)?.title ?? '—';

  return (
    <div className="flex flex-col gap-5">
      {/* Compact page header */}
      <div className="border-b border-border/60 pb-3 mb-1">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div className="flex flex-col gap-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {t('dashboard')}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {t('welcome')}, <span dir="auto">{profile?.display_name}</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <a href="/dashboard" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
              {t('goHome')}
            </a>
          </div>
        </div>
      </div>

      {/* Tally Strip — compact stat strip */}
      <TallyStrip
        items={[
          { label: t('totalStudents'), value: students.length, sub: '', icon: <Users className="h-4 w-4" aria-hidden />, tone: 'default' },
          { label: t('totalAssignments'), value: assignments.length, sub: `${overdueCount} ${t('overdueLower')}`, icon: <FileText className="h-4 w-4" aria-hidden />, tone: 'default' },
          { label: t('totalSubmissions'), value: submittedCount, sub: `${lateCount} ${t('lateLower')}`, icon: <ClipboardCheck className="h-4 w-4" aria-hidden />, tone: 'success' },
          { label: t('missing'), value: missingCount, sub: '', icon: <AlertTriangle className="h-4 w-4" aria-hidden />, tone: 'destructive' },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent submissions */}
        <section className="lg:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2 mb-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {t('recentActivity')}
              </p>
            </div>
            <Link to="/submissions">
              <Button variant="ghost" size="sm">
                {t('viewDetails')} <Chevron direction="right" />
              </Button>
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="rounded-lg border border-border/60 bg-secondary/40 p-4 text-center">
              <EmptyState title={t('noSubmissions')} text={t('emptyStateText')} />
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {recent.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-3 py-3.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[9px] font-bold text-muted-foreground">
                    {studentName(s.student_id).slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground" dir="auto">
                      {studentName(s.student_id)}
                    </p>
                    <p className="truncate text-[10px] text-muted-foreground" dir="auto">
                      {assignmentTitle(s.assignment_id)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusPill status={s.status as 'submitted' | 'reviewed' | 'late'} />
                    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Clock3 className="h-3 w-3" aria-hidden /> {formatDate(s.submitted_at, true)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Assignments overview */}
        <section className="lg:col-span-2">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2 mb-3">
            <SectionHeader title={t('assignments')} />
            <Link to="/assignments">
              <Button variant="ghost" size="sm">
                {t('viewDetails')} <Chevron direction="right" />
              </Button>
            </Link>
          </div>

          {assignments.length === 0 ? (
            <div className="rounded-lg border border-border/60 bg-secondary/40 p-4 text-center">
              <EmptyState title={t('noAssignments')} text={t('emptyStateText')} />
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {assignments.slice(0, 6).map((a) => {
                const count = submissions.filter((s) => s.assignment_id === a.id).length;
                const closed = isOverdue(a.deadline);
                return (
                  <li key={a.id} className="flex items-center gap-3 px-3 py-3.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground" dir="auto">
                        {a.title}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {count}/{students.length} {t('submittedLower')} · {formatDate(a.deadline, true)}
                      </p>
                    </div>
                    <StatusPill status={closed ? 'closed' : 'open'} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to="/submissions">
          <Button>
            <CheckCircle2 className="h-4 w-4" aria-hidden /> {t('review')}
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