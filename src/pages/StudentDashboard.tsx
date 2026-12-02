import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  UploadCloud,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
  RefreshCw,
  Eye,
  Download,
  Star,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  SectionHeader,
  useToasts,
  Toasts,
  TallyStrip,
  DeadlineRail,
  StatusPill,
} from '@/components/ui';
import { FileUpload, type SubmissionTarget } from '@/components/FileUpload';
import { FilePreview } from '@/components/FilePreview';
import { FileIcon } from '@/components/FileIcon';
import {
  ALLOWED_EXTENSIONS,
  DEFAULT_MAX_FILE_SIZE_MB,
  formatBytes,
  formatDate,
  isOverdue,
  timeUntil,
} from '@/lib/constants';
import { downloadFile } from '@/lib/upload';
import type { Assignment, Submission, SubmissionFile, Feedback, AppSettings } from '@/lib/types';
import { cn } from '@/lib/utils';

interface Row {
  assignment: Assignment;
  submission: Submission | null;
  files: SubmissionFile[];
  feedback: Feedback | null;
}

export function StudentDashboard() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { toasts, push } = useToasts();
  const [rows, setRows] = useState<Row[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadTarget, setUploadTarget] = useState<Assignment | null>(null);
  const [previewFile, setPreviewFile] = useState<SubmissionFile | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!profile) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [aRes, sRes, settingsRes] = await Promise.all([
        supabase.from('assignments').select('*').eq('class_id', profile.class_id ?? '').order('deadline', { ascending: true, nullsFirst: false }),
        supabase.from('submissions').select('*').eq('student_id', profile.id),
        supabase.from('app_settings').select('*'),
      ]);

      if (aRes.error) throw new Error(aRes.error.message);
      if (sRes.error) throw new Error(sRes.error.message);

      const assignments = (aRes.data ?? []) as Assignment[];
      const submissions = (sRes.data ?? []) as Submission[];
      const submissionIds = submissions.map((s) => s.id);

      let files: SubmissionFile[] = [];
      let feedbacks: Feedback[] = [];
      if (submissionIds.length > 0) {
        const [fRes, fbRes] = await Promise.all([
          supabase.from('submission_files').select('*').in('submission_id', submissionIds).order('uploaded_at', { ascending: false }),
          supabase.from('feedback').select('*').in('submission_id', submissionIds),
        ]);
        files = (fRes.data ?? []) as SubmissionFile[];
        feedbacks = (fbRes.data ?? []) as Feedback[];
      }

      const settingsMap = Object.fromEntries((settingsRes.data ?? []).map((s) => [s.key, s.value]));
      setSettings({
        max_file_size_mb: Number(settingsMap.max_file_size_mb ?? 50),
        allowed_extensions: Array.isArray(settingsMap.allowed_extensions) ? settingsMap.allowed_extensions : [],
        upload_enabled: settingsMap.upload_enabled !== false,
        class_name: String(settingsMap.class_name ?? 'Monssif Classroom'),
      });

      const built: Row[] = assignments.map((a) => {
        const sub = submissions.find((s) => s.assignment_id === a.id) ?? null;
        return {
          assignment: a,
          submission: sub,
          files: sub ? files.filter((f) => f.submission_id === sub.id) : [],
          feedback: sub ? (feedbacks.find((f) => f.submission_id === sub.id) ?? null) : null,
        };
      });
      setRows(built);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [profile, t]);

  useEffect(() => { void load(); }, [load]);

  const ensureSubmission = useCallback(
    async (assignmentId: string): Promise<SubmissionTarget | null> => {
      if (!profile) return null;
      const findExisting = async () => {
        const { data } = await supabase
          .from('submissions')
          .select('id')
          .eq('assignment_id', assignmentId)
          .eq('student_id', profile.id)
          .maybeSingle();
        return data?.id ?? null;
      };

      const existingId = await findExisting();
      if (existingId) return { id: existingId, created: false };

      const { data, error: insertError } = await supabase
        .from('submissions')
        .insert({ assignment_id: assignmentId, student_id: profile.id, status: 'submitted' })
        .select('id')
        .single();
      if (!insertError && data) return { id: data.id, created: true };

      // Another tab may have created it between the lookup and insert.
      const racedId = await findExisting();
      if (racedId) return { id: racedId, created: false };

      push(insertError?.message ?? 'Impossible de créer la soumission.', 'error');
      return null;
    },
    [profile, push],
  );

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const total = rows.length;
  const submitted = rows.filter((r) => r.submission).length;
  const late = rows.filter((r) => r.submission?.status === 'late').length;
  const overdue = rows.filter((r) => !r.submission && isOverdue(r.assignment.deadline)).length;
  const grades = rows
    .map((r) => r.feedback?.grade ?? r.submission?.grade)
    .filter((g): g is number => g !== null && g !== undefined);
  const avgGrade = grades.length > 0 ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1) : '—';
  const uploadsEnabled = settings?.upload_enabled !== false;
  const globalMaxSize = settings?.max_file_size_mb ?? DEFAULT_MAX_FILE_SIZE_MB;
  const globalAllowedExtensions = settings?.allowed_extensions ?? [...ALLOWED_EXTENSIONS];

  const effectiveAssignment = (assignment: Assignment): Assignment => ({
    ...assignment,
    max_file_size_mb: Math.min(assignment.max_file_size_mb, globalMaxSize),
    allowed_extensions: assignment.allowed_extensions.filter((ext) =>
      globalAllowedExtensions.includes(ext),
    ),
  });

  const statusOf = (
    row: Row,
  ): { status: 'pending' | 'submitted' | 'reviewed' | 'late'; label: string } => {
    if (!row.submission) {
      if (isOverdue(row.assignment.deadline)) return { status: 'late', label: t('late') };
      return { status: 'pending', label: t('pending') };
    }
    if (row.submission.status === 'reviewed') return { status: 'reviewed', label: t('reviewed') };
    if (row.submission.status === 'late') return { status: 'late', label: t('late') };
    return { status: 'submitted', label: t('submitted') };
  };

  const handleDownload = async (file: SubmissionFile) => {
    try {
      await downloadFile(file.file_path, file.file_name);
    } catch {
      push(t('errorGeneric'), 'error');
    }
  };

  const deadlineItems = rows.map((row) => ({
    id: row.assignment.id,
    title: row.assignment.title,
    deadline: row.assignment.deadline,
    status: (row.submission ? 'submitted' : isOverdue(row.assignment.deadline) ? 'closed' : 'open') as 'open' | 'closed' | 'submitted',
  }));

  return (
    <div className="flex flex-col gap-5">
      <Toasts toasts={toasts} />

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
          { label: t('totalAssignments'), value: total, sub: t('totalAssignmentsLower'), icon: <FileText className="h-4 w-4" aria-hidden />, tone: 'default' },
          { label: t('submitted'), value: submitted, sub: t('submittedLower'), icon: <CheckCircle2 className="h-4 w-4" aria-hidden />, tone: 'success' },
          { label: t('late'), value: late + overdue, sub: t('lateLower'), icon: <AlertTriangle className="h-4 w-4" aria-hidden />, tone: 'destructive' },
          { label: t('grade'), value: avgGrade, sub: t('gradeOutOf'), icon: <Star className="h-4 w-4" aria-hidden />, tone: 'warning' },
        ]}
      />

      {!uploadsEnabled && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-warning-foreground">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          <p>{t('uploadDisabled')}</p>
        </div>
      )}

      {/* Deadline Rail */}
      <DeadlineRail items={deadlineItems} />

      {/* Assignments */}
      <section aria-label={t('assignments')}>
        <div className="flex items-center justify-between gap-3">
          <SectionHeader title={t('assignments')} subtitle={t('deadline')} />
          <Button variant="ghost" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden /> {t('retry')}
          </Button>
        </div>

        {rows.length === 0 ? (
          <Card className="mt-4">
            <CardContent className="p-8 text-center">
              <EmptyState
                icon={<FileText className="h-6 w-6" aria-hidden />}
                title={t('noAssignments')}
                text={t('emptyStateText')}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {rows.map((row, i) => {
              const status = statusOf(row);
              const closed = isOverdue(row.assignment.deadline);
              const effective = effectiveAssignment(row.assignment);
              const canUpload =
                uploadsEnabled &&
                effective.is_active &&
                !closed &&
                effective.allowed_extensions.length > 0;
              return (
                <Card key={row.assignment.id} className="group animate-fade-up overflow-hidden rounded-lg border border-border" style={{ animationDelay: `${i * 30}ms` }}>
                  <div className="flex flex-col gap-3 px-4 py-4 sm:px-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{t('topic')}</p>
                        <h3 className="mt-0.5 font-display text-base font-bold text-foreground tracking-tight" dir="auto">{row.assignment.title}</h3>
                        {row.assignment.description && (
                          <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2" dir="auto">{row.assignment.description}</p>
                        )}
                      </div>
                      <StatusPill status={status.status} labelOverride={status.label} className="shrink-0" />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-foreground" dir="auto">{formatDate(row.assignment.deadline, true)}</p>
                      <span className={cn('text-[10px] font-medium', closed ? 'text-destructive' : 'text-muted-foreground')}>
                        {closed ? t('closed') : timeUntil(row.assignment.deadline)}
                      </span>
                    </div>
                  </div>

                  {row.files.length > 0 && (
                    <div className="divide-y divide-border border-t border-border px-4 py-1">
                      {row.files.map((file) => (
                        <div key={file.id} className="flex items-center gap-3 py-2">
                          <FileIcon extension={file.file_extension} mimeType={file.mime_type} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-foreground" dir="auto">{file.file_name}</p>
                            <p className="text-[10px] text-muted-foreground">{formatBytes(file.file_size)}</p>
                          </div>
                          <button onClick={() => setPreviewFile(file)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent/50" aria-label={`${t('preview')} ${file.file_name}`}>
                            <Eye className="h-4 w-4" aria-hidden />
                          </button>
                          <button onClick={() => void handleDownload(file)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent/50" aria-label={`${t('download')} ${file.file_name}`}>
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
                          <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">{row.feedback.grade} / 20</span>
                        )}
                      </div>
                      {row.feedback.comment && (
                        <p className="mt-1 text-sm text-foreground" dir="auto">{row.feedback.comment}</p>
                      )}
                    </div>
                  )}
                  <div className="px-4 py-3 flex items-center justify-between gap-3 border-t border-border">
                    {row.submission ? (
                      canUpload ? (
                        <Button size="sm" onClick={() => setUploadTarget(row.assignment)}>
                          <RefreshCw className="h-3.5 w-3.5" aria-hidden /> {t('replace')}
                        </Button>
                      ) : (
                        <p className="text-[10px] text-muted-foreground">{closed ? t('deadlinePassed') : t('uploadDisabled')}</p>
                      )
                    ) : canUpload ? (
                      <Button size="sm" onClick={() => setUploadTarget(row.assignment)}>
                        <UploadCloud className="h-3.5 w-3.5" aria-hidden /> {t('upload')}
                      </Button>
                    ) : (
                      <p className="text-[10px] text-muted-foreground">{closed ? t('deadlinePassed') : t('uploadDisabled')}</p>
                    )}
                    {row.submission && (
                      <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        <Clock3 className="h-3 w-3" aria-hidden /> {t('submittedOn')} {formatDate(row.submission.submitted_at, true)}
                      </span>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {rows.some((r) => r.submission) && (
        <section aria-label={t('history')} className="mt-5">
          <div className="flex items-center gap-2">
            <SectionHeader title={t('history')} />
          </div>
          <Card className="mt-4 divide-y divide-border">
            {rows.filter((r) => r.submission).map((row) => (
              <div key={row.assignment.id} className="flex items-center gap-3 px-4 py-3">
                <FileIcon extension={row.files[0]?.file_extension} mimeType={row.files[0]?.mime_type} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground" dir="auto">{row.assignment.title}</p>
                  <p className="text-[10px] text-muted-foreground">{row.files.length} {t('filesLower')} · {formatDate(row.submission?.submitted_at, true)}</p>
                </div>
                {(row.feedback?.grade ?? row.submission?.grade) !== null &&
                  (row.feedback?.grade ?? row.submission?.grade) !== undefined && (
                    <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-bold text-warning-foreground">
                      {row.feedback?.grade ?? row.submission?.grade} / 20
                    </span>
                  )}
                <StatusPill status={row.submission!.status as 'submitted' | 'reviewed' | 'late'} />
              </div>
            ))}
          </Card>
        </section>
      )}

      <Modal open={!!uploadTarget} onClose={() => { setUploadTarget(null); }} title={uploadTarget ? `${t('upload')} — ${uploadTarget.title}` : ''}>
        {uploadTarget && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {t('deadline')} : {formatDate(effectiveAssignment(uploadTarget).deadline, true)} · {t('maxSize')} : {effectiveAssignment(uploadTarget).max_file_size_mb} Mo
            </p>
            <UploadFlow
              key={uploadTarget.id}
              assignment={effectiveAssignment(uploadTarget)}
              ensureSubmissionId={() => ensureSubmission(uploadTarget.id)}
              onComplete={({ failed }) => {
                void load(true);
                if (failed === 0) {
                  setUploadTarget(null);
                  push(t('uploadSuccess'));
                }
              }}
              onError={(msg) => { push(msg, 'error'); }}
            />
          </div>
        )}
      </Modal>

      <Modal open={!!previewFile} onClose={() => setPreviewFile(null)} title={previewFile?.file_name ?? ''} maxWidth="max-w-3xl">
        {previewFile && <FilePreview file={previewFile} />}
      </Modal>
    </div>
  );
}

function UploadFlow({
  assignment,
  ensureSubmissionId,
  onComplete,
  onError,
}: {
  assignment: Assignment;
  ensureSubmissionId: () => Promise<SubmissionTarget | null>;
  onComplete: (result: { uploaded: number; failed: number }) => void;
  onError: (msg: string) => void;
}) {
  return (
    <FileUpload
      assignment={assignment}
      ensureSubmissionId={ensureSubmissionId}
      onComplete={onComplete}
      onError={onError}
    />
  );
}