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
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Badge, Button, Card, CardContent, EmptyState, ErrorState, LoadingState, StatCard, SectionHeader, Chevron } from '../components/ui';
import { formatDate, isOverdue } from '../lib/constants';
import type { Assignment, Submission, Profile } from '../lib/types';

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
      setAssignments((aData ?? []) as Assignment[]);
      setSubmissions((sData ?? []) as Submission[]);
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

  const totalExpected = assignments.length * students.length;
  const submittedCount = submissions.length;
  const reviewedCount = submissions.filter((s) => s.status === 'reviewed').length;
  const lateCount = submissions.filter((s) => s.status === 'late').length;
  const missingCount = Math.max(0, totalExpected - submittedCount);
  const overdueCount = assignments.filter((a) => isOverdue(a.deadline)).length;

  const recent = [...submissions]
    .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime())
    .slice(0, 6);

  const studentName = (id: string) => students.find((s) => s.id === id)?.display_name ?? '—';
  const assignmentTitle = (id: string) => assignments.find((a) => a.id === id)?.title ?? '—';

  return (
    <div className="flex flex-col gap-6">
      <section className="overflow-hidden rounded-2xl border border-border bg-primary p-6 text-primary-foreground shadow-sm">
        <div className="flex items-center gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground/90">{t('tagline')}</p>
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {t('welcome')}, <span className="text-primary-foreground" dir="auto">{profile?.display_name}</span>
        </h1>
        <p className="mt-2 max-w-md text-primary-foreground/90">
          {submittedCount}/{totalExpected} {t('totalSubmissions').toLowerCase()} · {reviewedCount} {t('reviewed').toLowerCase()}
        </p>
      </section>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-4 w-4" aria-hidden />}
          label={t('totalStudents')}
          value={String(students.length)}
          accent="text-primary"
        />
        <StatCard
          icon={<FileText className="h-4 w-4" aria-hidden />}
          label={t('totalAssignments')}
          value={String(assignments.length)}
          sub={`${overdueCount} ${t('overdue').toLowerCase()}`}
          accent="text-primary"
        />
        <StatCard
          icon={<ClipboardCheck className="h-4 w-4" aria-hidden />}
          label={t('totalSubmissions')}
          value={String(submittedCount)}
          sub={`${lateCount} ${t('late').toLowerCase()}`}
          accent="text-success-foreground bg-success/10"
        />
        <StatCard
          icon={<AlertTriangle className="h-4 w-4" aria-hidden />}
          label={t('missing')}
          value={String(missingCount)}
          accent="text-destructive-foreground bg-destructive/10"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="mt-4">
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border">
            <SectionHeader title={t('recentActivity')} />
            <Link to="/submissions">
              <Button variant="ghost" size="sm">
                {t('viewDetails')} <Chevron direction="right" />
              </Button>
            </Link>
          </div>
          {recent.length === 0 ? (
            <CardContent className="p-8 text-center">
              <EmptyState title={t('noSubmissions')} text={t('emptyStateText')} />
            </CardContent>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                    {studentName(s.student_id).slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground" dir="auto">{studentName(s.student_id)}</p>
                    <p className="truncate text-[10px] text-muted-foreground" dir="auto">{assignmentTitle(s.assignment_id)}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge className={s.status === 'reviewed' ? 'bg-primary/10 text-primary-foreground border border-primary/20' : s.status === 'late' ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-secondary text-secondary-foreground border border-border'}>
                      {t(s.status as 'submitted' | 'reviewed' | 'late')}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Clock3 className="h-3 w-3" aria-hidden /> {formatDate(s.submitted_at, true)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="mt-4">
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border">
            <SectionHeader title={t('assignments')} />
            <Link to="/assignments">
              <Button variant="ghost" size="sm">
                {t('viewDetails')} <Chevron direction="right" />
              </Button>
            </Link>
          </div>
          {assignments.length === 0 ? (
            <CardContent className="p-8 text-center">
              <EmptyState title={t('noAssignments')} text={t('emptyStateText')} />
            </CardContent>
          ) : (
            <ul className="divide-y divide-border">
              {assignments.slice(0, 6).map((a) => {
                const count = submissions.filter((s) => s.assignment_id === a.id).length;
                const closed = isOverdue(a.deadline);
                return (
                  <li key={a.id} className="flex items-center gap-3 px-5 py-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground" dir="auto">{a.title}</p>
                      <p className="text-[10px] text-muted-foreground">{count}/{students.length} {t('submitted').toLowerCase()} · {formatDate(a.deadline, true)}</p>
                    </div>
                    <Badge className={closed ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-success/10 text-success border border-success/20'}>
                      {closed ? t('closed') : t('open')}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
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
