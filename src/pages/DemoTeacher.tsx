import { Link } from 'react-router-dom';
import { FileText, ClipboardCheck, AlertTriangle, Users, Clock3, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDemoAuth } from '@/contexts/DemoAuthContext';
import { Button, EmptyState, SectionHeader, Chevron, TallyStrip, StatusPill, useToasts, Toasts } from '@/components/ui';
import { formatDate, isOverdue } from '@/lib/constants';

interface DemoStudent {
  id: string;
  username: string;
  display_name: string;
  role: 'student';
  class_id: string | null;
  is_active: boolean;
}

interface DemoAssignment {
  id: string;
  title: string;
  deadline: string;
  is_active: boolean;
}

interface DemoSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  status: 'submitted' | 'reviewed' | 'late';
  grade: number | null;
  submitted_at: string;
}

const MOCK_STUDENTS: DemoStudent[] = [
  { id: 's1', username: 'eleve.dupont', display_name: 'Dupont Sara', role: 'student', class_id: 'classe-demo-1', is_active: true },
  { id: 's2', username: 'eleve.martin', display_name: 'Martin Lina', role: 'student', class_id: 'classe-demo-1', is_active: true },
  { id: 's3', username: 'eleve.bernard', display_name: 'Bernard Thomas', role: 'student', class_id: 'classe-demo-1', is_active: true },
  { id: 's4', username: 'eleve.petit', display_name: 'Petit Chloé', role: 'student', class_id: 'classe-demo-1', is_active: true },
  { id: 's5', username: 'eleve.robert', display_name: 'Robert Lucas', role: 'student', class_id: 'classe-demo-1', is_active: true },
];

const MOCK_ASSIGNMENTS: DemoAssignment[] = [
  { id: 'a1', title: 'Exposé sur l’eau et les milieux aquatiques', deadline: '2026-12-15T23:59:00Z', is_active: true },
  { id: 'a2', title: 'Commentaire composé — "L’Étranger" d’Albert Camus', deadline: '2026-12-10T23:59:00Z', is_active: true },
  { id: 'a3', title: 'Rapport de TP — Chimie : oxydo-réduction', deadline: '2026-11-20T23:59:00Z', is_active: false },
];

const MOCK_SUBMISSIONS: DemoSubmission[] = [
  { id: 'sub-1', assignment_id: 'a1', student_id: 's1', status: 'reviewed', grade: 16, submitted_at: '2026-12-01T08:30:00Z' },
  { id: 'sub-2', assignment_id: 'a1', student_id: 's2', status: 'reviewed', grade: 14, submitted_at: '2026-12-01T10:15:00Z' },
  { id: 'sub-3', assignment_id: 'a1', student_id: 's3', status: 'submitted', grade: null, submitted_at: '2026-12-02T09:00:00Z' },
  { id: 'sub-4', assignment_id: 'a2', student_id: 's1', status: 'reviewed', grade: 12, submitted_at: '2026-12-01T16:45:00Z' },
  { id: 'sub-5', assignment_id: 'a2', student_id: 's4', status: 'late', grade: null, submitted_at: '2026-12-11T08:00:00Z' },
];

export function DemoTeacher() {
  const { profile } = useDemoAuth();
  const { t } = useLanguage();
  const { toasts, push } = useToasts();

  const totalExpected = MOCK_ASSIGNMENTS.length * MOCK_STUDENTS.length;
  const submittedCount = MOCK_SUBMISSIONS.length;
  const lateCount = MOCK_SUBMISSIONS.filter((s) => s.status === 'late').length;
  const missingCount = Math.max(0, totalExpected - submittedCount);
  const overdueCount = MOCK_ASSIGNMENTS.filter((a) => isOverdue(a.deadline)).length;

  const recent = [...MOCK_SUBMISSIONS]
    .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime())
    .slice(0, 6);

  const studentName = (id: string) => MOCK_STUDENTS.find((s) => s.id === id)?.display_name ?? '—';
  const assignmentTitle = (id: string) => MOCK_ASSIGNMENTS.find((a) => a.id === id)?.title ?? '—';

  const handleReview = () => {
    push('Accès aux soumissions — simulation uniquement.', 'info');
  };

  return (
    <div className="flex flex-col gap-5">
      <Toasts toasts={toasts} />

      {/* Page header */}
      <div className="border-b border-border/60 pb-3 mb-1">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div className="flex flex-col gap-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {t('dashboard')}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {t('welcome')}, {profile?.display_name}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/demo" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
              ← {t('goHome')}
            </Link>
          </div>
        </div>
      </div>

      {/* Tally Strip */}
      <TallyStrip
        items={[
          { label: t('totalStudents'), value: MOCK_STUDENTS.length, sub: '', icon: <Users className="h-4 w-4" aria-hidden />, tone: 'default' },
          { label: t('totalAssignments'), value: MOCK_ASSIGNMENTS.length, sub: `${overdueCount} ${t('overdueLower')}`, icon: <FileText className="h-4 w-4" aria-hidden />, tone: 'default' },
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
            <Link to="/demo/submissions" onClick={(e) => { e.preventDefault(); push('Simule la navigation vers les soumissions.', 'info'); }}>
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
                    <p className="truncate text-sm font-semibold text-foreground">{studentName(s.student_id)}</p>
                    <p className="truncate text-[10px] text-muted-foreground">{assignmentTitle(s.assignment_id)}</p>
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
            <Link to="/demo/assignments" onClick={(e) => { e.preventDefault(); push('Simule la navigation vers les exposés.', 'info'); }}>
              <Button variant="ghost" size="sm">
                {t('viewDetails')} <Chevron direction="right" />
              </Button>
            </Link>
          </div>

          {MOCK_ASSIGNMENTS.length === 0 ? (
            <div className="rounded-lg border border-border/60 bg-secondary/40 p-4 text-center">
              <EmptyState title={t('noAssignments')} text={t('emptyStateText')} />
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {MOCK_ASSIGNMENTS.slice(0, 6).map((a) => {
                const count = MOCK_SUBMISSIONS.filter((s) => s.assignment_id === a.id).length;
                const closed = isOverdue(a.deadline);
                return (
                  <li key={a.id} className="flex items-center gap-3 px-3 py-3.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <FileText className="h-4 w-4" aria-hidden />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{a.title}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {count}/{MOCK_STUDENTS.length} {t('submittedLower')} · {formatDate(a.deadline, true)}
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
        <button onClick={handleReview} className="flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent/50 transition-colors">
          <CheckCircle2 className="h-4 w-4" aria-hidden /> {t('review')}
        </button>
        <Link to="/demo/assignments" onClick={(e) => { e.preventDefault(); push('Simulation — création d\'exposé désactivée en démo.', 'info'); }}>
          <Button variant="outline">
            <FileText className="h-4 w-4" aria-hidden /> {t('createAssignment')}
          </Button>
        </Link>
      </div>
    </div>
  );
}
