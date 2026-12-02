import { Link } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  Star,
  UploadCloud,
  RefreshCw,
  Eye,
  Download,
  Clock3,
  MessageSquare,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDemoAuth } from '@/contexts/DemoAuthContext';
import {
  Button,
  Card,
  SectionHeader,
  TallyStrip,
  StatusPill,
  ListRow,
  Avatar,
  useToasts,
  Toasts,
} from '@/components/ui';
import { formatBytes, formatDate, isOverdue, timeUntil } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface DemoAssignment {
  id: string;
  title: string;
  description: string | null;
  deadline: string;
  is_active: boolean;
  max_file_size_mb: number;
  allowed_extensions: string[];
}

interface DemoSubmission {
  id: string;
  assignment_id: string;
  student_id: string;
  status: 'submitted' | 'reviewed' | 'late';
  grade: number | null;
  submitted_at: string;
}

interface DemoFile {
  id: string;
  submission_id: string;
  file_name: string;
  file_extension: string;
  mime_type: string | null;
  file_size: number;
  uploaded_at: string;
}

interface DemoFeedback {
  submission_id: string;
  grade: number | null;
  comment: string | null;
}

const MOCK_ASSIGNMENTS: DemoAssignment[] = [
  {
    id: 'assign-1',
    title: 'Exposé sur l’eau et les milieux aquatiques',
    description: 'Analyse des enjeux environnementaux liés à la gestion de l’eau. Plan attendu : introduction, développement en trois parties, conclusion.',
    deadline: '2026-12-15T23:59:00Z',
    is_active: true,
    max_file_size_mb: 50,
    allowed_extensions: ['pdf', 'docx'],
  },
  {
    id: 'assign-2',
    title: 'Commentaire composé — "L’Étranger" d’Albert Camus',
    description: 'Commentaire du chapitre 1 de L’Étranger. Travailler sur l’absurde et le personnage de Meursault.',
    deadline: '2026-12-10T23:59:00Z',
    is_active: true,
    max_file_size_mb: 20,
    allowed_extensions: ['pdf'],
  },
  {
    id: 'assign-3',
    title: 'Rapport de TP — Chimie : réactions d’oxydo-réduction',
    description: 'Compte-rendu des expériences réalisées en séance de TP. Inclure schémas et équations.',
    deadline: '2026-11-20T23:59:00Z',
    is_active: false,
    max_file_size_mb: 30,
    allowed_extensions: ['pdf', 'jpg', 'png'],
  },
];

const MOCK_SUBMISSIONS: DemoSubmission[] = [
  {
    id: 'sub-1',
    assignment_id: 'assign-1',
    student_id: 'demo-student',
    status: 'reviewed',
    grade: 16,
    submitted_at: '2026-12-01T08:30:00Z',
  },
  {
    id: 'sub-2',
    assignment_id: 'assign-2',
    student_id: 'demo-student',
    status: 'submitted',
    grade: null,
    submitted_at: '2026-12-02T14:15:00Z',
  },
];

const MOCK_FILES: DemoFile[] = [
  {
    id: 'file-1',
    submission_id: 'sub-1',
    file_name: 'expose-eau.pdf',
    file_extension: 'pdf',
    mime_type: 'application/pdf',
    file_size: 1245000,
    uploaded_at: '2026-12-01T08:30:00Z',
  },
  {
    id: 'file-2',
    submission_id: 'sub-2',
    file_name: 'commentaire-camus.docx',
    file_extension: 'docx',
    mime_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    file_size: 890000,
    uploaded_at: '2026-12-02T14:15:00Z',
  },
];

const MOCK_FEEDBACK: DemoFeedback[] = [
  {
    submission_id: 'sub-1',
    grade: 16,
    comment: 'Excellent analyse des enjeux environnementaux. La structure est claire et les arguments sont bien développés.',
  },
];

export function DemoStudent() {
  const { profile } = useDemoAuth();
  const { t } = useLanguage();
  const { toasts, push } = useToasts();

  const rows = MOCK_ASSIGNMENTS.map((a) => {
    const sub = MOCK_SUBMISSIONS.find((s) => s.assignment_id === a.id) ?? null;
    const files = sub ? MOCK_FILES.filter((f) => f.submission_id === sub.id) : [];
    const feedback = sub ? (MOCK_FEEDBACK.find((f) => f.submission_id === sub.id) ?? null) : null;
    const closed = isOverdue(a.deadline);
    const canUpload = !sub && !closed;

    let status: { tone: string; label: string };
    if (!sub) {
      if (closed) status = { tone: 'destructive', label: t('closed') };
      else status = { tone: 'secondary', label: t('pending') };
    } else if (sub.status === 'reviewed') {
      status = { tone: 'primary', label: t('reviewed') };
    } else if (sub.status === 'late') {
      status = { tone: 'destructive', label: t('late') };
    } else {
      status = { tone: 'secondary', label: t('submitted') };
    }

    return { assignment: a, submission: sub, files, feedback, status, closed, canUpload };
  });

  const total = rows.length;
  const submitted = rows.filter((r) => r.submission).length;
  const late = rows.filter((r) => r.submission?.status === 'late').length;
  const overdue = rows.filter((r) => !r.submission && r.closed).length;
  const grades = rows.map((r) => r.submission?.grade).filter((g): g is number => g !== null && g !== undefined);
  const avgGrade = grades.length > 0 ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1) : '—';

  const deadlineItems = rows.map((row) => ({
    id: row.assignment.id,
    title: row.assignment.title,
    deadline: row.assignment.deadline,
    status: (row.submission ? 'submitted' : row.closed ? 'closed' : 'open') as 'open' | 'closed' | 'submitted',
  }));

  const handlePreview = (file: DemoFile) => {
    push(`Aperçu de ${file.file_name} — simulation uniquement (aucun fichier réel).`, 'info');
  };

  const handleDownload = (file: DemoFile) => {
    push(`Téléchargement de ${file.file_name} — simulation uniquement.`, 'info');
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
          { label: t('totalAssignments'), value: total, sub: t('totalAssignmentsLower'), icon: <FileText className="h-4 w-4" aria-hidden />, tone: 'default' },
          { label: t('submitted'), value: submitted, sub: t('submittedLower'), icon: <CheckCircle2 className="h-4 w-4" aria-hidden />, tone: 'success' },
          { label: t('late'), value: late + overdue, sub: t('lateLower'), icon: <AlertTriangle className="h-4 w-4" aria-hidden />, tone: 'destructive' },
          { label: t('grade'), value: avgGrade, sub: t('gradeOutOf'), icon: <Star className="h-4 w-4" aria-hidden />, tone: 'warning' },
        ]}
      />

      {/* Deadline Rail */}
      <div className="mt-4">
        <SectionHeader title={t('deadline')} subtitle="Échéances à venir" />
        <div className="mt-3 space-y-2">
          {deadlineItems.map((item) => (
            <ListRow
              key={item.id}
              avatar={<Avatar name={item.title} size="sm" />}
              title={item.title}
              secondary={formatDate(item.deadline, true)}
              status={
                item.status === 'submitted'
                  ? <Badge tone="primary">{t('submitted')}</Badge>
                  : item.status === 'closed'
                    ? <Badge tone="destructive">{t('closed')}</Badge>
                    : <Badge tone="secondary">{t('open')}</Badge>
              }
            />
          ))}
        </div>
      </div>

      {/* Assignments */}
      <section aria-label={t('assignments')} className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <SectionHeader title={t('assignments')} subtitle={t('deadline')} />
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {rows.map((row) => (
            <Card
              key={row.assignment.id}
              className="group overflow-hidden rounded-lg border border-border"
            >
              <div className="grid grid-cols-2 gap-0 px-4 py-4 sm:grid-cols-4 sm:px-6">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {t('topic')}
                  </p>
                  <h3 className="mt-0.5 font-display text-base font-bold text-foreground tracking-tight">
                    {row.assignment.title}
                  </h3>
                  {row.assignment.description && (
                    <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                      {row.assignment.description}
                    </p>
                  )}
                </div>
                <div className="flex items-end justify-end gap-2">
                  <StatusPill
                    status={row.status.tone === 'destructive' ? 'late' : row.status.tone === 'primary' ? 'reviewed' : 'submitted'}
                    labelOverride={row.status.label}
                  />
                </div>
                <div className="flex flex-col items-end gap-1">
                  <p className="text-[11px] font-bold text-foreground">
                    {formatDate(row.assignment.deadline, true)}
                  </p>
                  <span className={cn('text-[10px] font-medium', row.closed ? 'text-destructive' : 'text-muted-foreground')}>
                    {row.closed ? t('closed') : timeUntil(row.assignment.deadline)}
                  </span>
                </div>
                <div className="flex items-end justify-end gap-2">
                  {row.canUpload ? (
                    <Button
                      size="sm"
                      onClick={() => push(`Dépôt pour "${row.assignment.title}" — simulation uniquement.`, 'info')}
                      className="px-3"
                    >
                      <UploadCloud className="h-3.5 w-3.5" aria-hidden /> {t('upload')}
                    </Button>
                  ) : (
                    <p className="text-[10px] text-muted-foreground">
                      {row.closed ? t('deadlinePassed') : t('uploadDisabled')}
                    </p>
                  )}
                </div>
              </div>

              {row.files.length > 0 && (
                <div className="border-t border-border divide-y divide-border px-4 py-3">
                  {row.files.map((file) => (
                    <div key={file.id} className="flex items-center gap-3">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-secondary text-[10px] font-bold text-muted-foreground">
                        {file.file_extension.toUpperCase().slice(0, 2)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{file.file_name}</p>
                        <p className="text-[10px] text-muted-foreground">{formatBytes(file.file_size)}</p>
                      </div>
                      <button
                        onClick={() => handlePreview(file)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent/50"
                        aria-label={`${t('preview')} ${file.file_name}`}
                      >
                        <Eye className="h-4 w-4" aria-hidden />
                      </button>
                      <button
                        onClick={() => handleDownload(file)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent/50"
                        aria-label={`${t('download')} ${file.file_name}`}
                      >
                        <Download className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {row.feedback && (
                <div className="border-t border-border bg-muted/50 px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-primary" aria-hidden />
                    <p className="text-[11px] font-bold text-primary">{t('feedback')}</p>
                    {row.feedback.grade !== null && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                        {row.feedback.grade} / 20
                      </span>
                    )}
                  </div>
                  {row.feedback.comment && (
                    <p className="mt-1 text-sm text-foreground">{row.feedback.comment}</p>
                  )}
                </div>
              )}
              <div className="px-4 py-3 flex items-center justify-between gap-3 border-t border-border">
                {row.submission ? (
                  row.canUpload ? (
                    <Button size="sm" onClick={() => push(`Remplacement — simulation uniquement.`, 'info')}>
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden /> {t('replace')}
                    </Button>
                  ) : (
                    <p className="text-[10px] text-muted-foreground">{t('deadlinePassed')}</p>
                  )
                ) : row.canUpload ? (
                  <Button size="sm" onClick={() => push(`Dépôt — simulation uniquement.`, 'info')}>
                    <UploadCloud className="h-3.5 w-3.5" aria-hidden /> {t('upload')}
                  </Button>
                ) : (
                  <p className="text-[10px] text-muted-foreground">{t('deadlinePassed')}</p>
                )}
                {row.submission && (
                  <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <Clock3 className="h-3 w-3" aria-hidden /> {t('submittedOn')} {formatDate(row.submission.submitted_at, true)}
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* History */}
      {rows.some((r) => r.submission) && (
        <section aria-label={t('history')} className="mt-6">
          <div className="flex items-center gap-2">
            <SectionHeader title={t('history')} />
          </div>
          <Card className="mt-4 divide-y divide-border">
            {rows.filter((r) => r.submission).map((row) => (
              <div key={row.assignment.id} className="flex items-center gap-3 px-4 py-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-secondary text-[10px] font-bold text-muted-foreground">
                  {row.files[0]?.file_extension.toUpperCase().slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">{row.assignment.title}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {row.files.length} {t('filesLower')} · {formatDate(row.submission?.submitted_at, true)}
                  </p>
                </div>
                {row.submission && row.submission.grade !== null && (
                  <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-bold text-warning-foreground">
                    {row.submission.grade} / 20
                  </span>
                )}
                {row.submission && (
                  <StatusPill status={row.submission.status as 'submitted' | 'reviewed' | 'late'} />
                )}
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}

function Badge({ tone, children }: { tone: 'primary' | 'destructive' | 'secondary' | 'success'; children: React.ReactNode }) {
  const toneMap = {
    primary: 'bg-primary/10 text-primary-foreground border border-primary/20',
    destructive: 'bg-destructive/10 text-destructive border border-destructive/20',
    secondary: 'bg-muted text-muted-foreground border border-border',
    success: 'bg-success/10 text-success border border-success/20',
  };
  return (
    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-1 rounded-md ${toneMap[tone]}`}>
      {children}
    </span>
  );
}
