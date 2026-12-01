import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  ClipboardCheck,
  AlertTriangle,
  CheckCircle2,
  Users,
  Clock3,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { Badge, Button, Card, EmptyState, ErrorState, LoadingState, StatCard } from '../components/ui';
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
        supabase.from('submissions').select('*'),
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

  useEffect(() => {
    void load();
  }, [load]);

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
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-violet-700 p-6 text-white shadow-lg shadow-brand-600/20 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-200">{t('tagline')}</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t('welcome')}, <span dir="auto">{profile?.display_name}</span>
        </h1>
        <p className="mt-2 max-w-xl text-brand-100">
          {submittedCount}/{totalExpected} {t('totalSubmissions').toLowerCase()} · {reviewedCount} {t('reviewed').toLowerCase()}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={<Users className="h-5 w-5" aria-hidden />}
          label={t('totalStudents')}
          value={String(students.length)}
          accent="bg-brand-600"
        />
        <StatCard
          icon={<FileText className="h-5 w-5" aria-hidden />}
          label={t('totalAssignments')}
          value={String(assignments.length)}
          sub={`${overdueCount} ${t('overdue').toLowerCase()}`}
          accent="bg-violet-500"
        />
        <StatCard
          icon={<ClipboardCheck className="h-5 w-5" aria-hidden />}
          label={t('totalSubmissions')}
          value={String(submittedCount)}
          sub={`${lateCount} ${t('late').toLowerCase()}`}
          accent="bg-emerald-500"
        />
        <StatCard
          icon={<AlertTriangle className="h-5 w-5" aria-hidden />}
          label={t('missing')}
          value={String(missingCount)}
          accent="bg-red-500"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h2 className="font-display text-lg font-bold text-ink dark:text-white">{t('recentActivity')}</h2>
            <Link to="/submissions">
              <Button variant="ghost" size="sm">
                {t('viewDetails')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
              </Button>
            </Link>
          </div>
          {recent.length === 0 ? (
            <EmptyState title={t('noSubmissions')} text={t('emptyStateText')} />
          ) : (
            <ul className="divide-y divide-line dark:divide-night-line">
              {recent.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet-500 text-xs font-bold text-white">
                    {studentName(s.student_id).slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink dark:text-white" dir="auto">
                      {studentName(s.student_id)}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400" dir="auto">
                      {assignmentTitle(s.assignment_id)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={s.status}>{t(s.status as 'submitted' | 'reviewed' | 'late')}</Badge>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock3 className="h-3 w-3" aria-hidden /> {formatDate(s.submitted_at, true)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <h2 className="font-display text-lg font-bold text-ink dark:text-white">{t('assignments')}</h2>
            <Link to="/assignments">
              <Button variant="ghost" size="sm">
                {t('viewDetails')} <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
              </Button>
            </Link>
          </div>
          {assignments.length === 0 ? (
            <EmptyState title={t('noAssignments')} text={t('emptyStateText')} />
          ) : (
            <ul className="divide-y divide-line dark:divide-night-line">
              {assignments.slice(0, 6).map((a) => {
                const count = submissions.filter((s) => s.assignment_id === a.id).length;
                return (
                  <li key={a.id} className="flex items-center gap-3 px-5 py-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                      <FileText className="h-5 w-5" aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink dark:text-white" dir="auto">
                        {a.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {count}/{students.length} {t('submitted').toLowerCase()} · {formatDate(a.deadline, true)}
                      </p>
                    </div>
                    <Badge tone={isOverdue(a.deadline) ? 'late' : 'submitted'}>
                      {isOverdue(a.deadline) ? t('closed') : t('open')}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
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
