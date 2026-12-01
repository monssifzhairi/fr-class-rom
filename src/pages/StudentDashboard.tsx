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
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  StatCard,
  SectionHeader,
  useToasts,
  Toasts,
} from '../components/ui';
import { FileUpload } from '../components/FileUpload';
import { FilePreview } from '../components/FilePreview';
import { FileIcon } from '../components/FileIcon';
import { formatBytes, formatDate, isOverdue, timeUntil } from '../lib/constants';
import { downloadFile } from '../lib/upload';
import type { Assignment, Submission, SubmissionFile, Feedback, AppSettings } from '../lib/types';
import { cn } from '../lib/utils';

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

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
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
      setLoading(false);
    }
  }, [profile, t]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const total = rows.length;
  const submitted = rows.filter((r) => r.submission).length;
  const reviewed = rows.filter((r) => r.submission?.status === 'reviewed').length;
  const late = rows.filter((r) => r.submission?.status === 'late').length;
  const overdue = rows.filter((r) => !r.submission && isOverdue(r.assignment.deadline)).length;
  const grades = rows.map((r) => r.submission?.grade).filter((g): g is number => g !== null && g !== undefined);
  const avgGrade = grades.length > 0 ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1) : '—';
  const progress = total > 0 ? Math.round((submitted / total) * 100) : 0;
  const uploadsEnabled = settings?.upload_enabled !== false;

  const statusOf = (row: Row): { tone: string; label: string } => {
    if (!row.submission) {
      if (isOverdue(row.assignment.deadline)) return { tone: 'destructive', label: t('late') };
      return { tone: 'secondary', label: t('pending') };
    }
    if (row.submission.status === 'reviewed') return { tone: 'primary', label: t('reviewed') };
    if (row.submission.status === 'late') return { tone: 'destructive', label: t('late') };
    return { tone: 'secondary', label: t('submitted') };
  };

  const handleDownload = async (file: SubmissionFile) => {
    try {
      await downloadFile(file.file_path, file.file_name);
    } catch {
      push(t('errorGeneric'), 'error');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Toasts toasts={toasts} />

      {/* Welcome */}
      <section className="overflow-hidden rounded-2xl border border-border bg-primary p-6 text-primary-foreground shadow-sm">
        <div className="flex items-center gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground/90">{t('tagline')}</p>
        </div>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {t('welcome')}, <span className="text-primary-foreground" dir="auto">{profile?.display_name}</span>
        </h1>
        <p className="mt-2 max-w-md text-primary-foreground/90">
          {submitted}/{total} {t('totalSubmissions').toLowerCase()} · {reviewed} {t('reviewed').toLowerCase()}
        </p>
        <div className="mt-4 max-w-xs">
          <div className="h-1.5 overflow-hidden rounded-full bg-primary-foreground/20">
            <div className="h-full rounded-full bg-primary-foreground transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-xs font-semibold text-primary-foreground/90">{progress}% {t('completed')}</p>
        </div>
      </section>

      {/* Stats */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-4">
        <StatCard
          icon={<FileText className="h-4 w-4" aria-hidden />}
          label={t('totalAssignments')}
          value={String(total)}
          accent="text-primary"
        />
        <StatCard
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden />}
          label={t('submitted')}
          value={String(submitted)}
          accent="text-success-foreground bg-success/10"
        />
        <StatCard
          icon={<AlertTriangle className="h-4 w-4" aria-hidden />}
          label={t('late')}
          value={String(late + overdue)}
          accent="text-destructive-foreground bg-destructive/10"
        />
        <StatCard
          icon={<Star className="h-4 w-4" aria-hidden />}
          label={t('grade')}
          value={avgGrade}
          sub={t('gradeOutOf')}
          accent="text-warning-foreground bg-warning/10"
        />
      </div>

      {!uploadsEnabled && (
        <div className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/5 p-3 text-xs text-warning-foreground">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
          <p>{t('uploadDisabled')}</p>
        </div>
      )}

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
              const canUpload = uploadsEnabled && row.assignment.is_active && !closed;
              return (
                <Card key={row.assignment.id} className="group animate-fade-up overflow-hidden rounded-xl border border-border" style={{ animationDelay: `${i * 30}ms` }}>
                  <div className="grid grid-cols-2 gap-0 px-5 py-5 sm:grid-cols-4 sm:px-6">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{t('topic')}</p>
                      <h3 className="mt-0.5 font-display text-base font-bold text-foreground tracking-tight" dir="auto">{row.assignment.title}</h3>
                      {row.assignment.description && (
                        <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2" dir="auto">{row.assignment.description}</p>
                      )}
                    </div>
                    <div className="flex items-end justify-end gap-2">
                      <Badge className={status.tone === 'destructive' ? 'bg-destructive/10 text-destructive border border-destructive/20' : status.tone === 'primary' ? 'bg-primary/10 text-primary-foreground border border-primary/20' : 'bg-secondary text-secondary-foreground border border-border'}>{status.label}</Badge>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <p className="text-[11px] font-bold text-foreground" dir="auto">{formatDate(row.assignment.deadline, true)}</p>
                      <span className={cn('text-[10px] font-medium', closed ? 'text-destructive' : 'text-muted-foreground')}>
                        {closed ? t('closed') : timeUntil(row.assignment.deadline)}
                      </span>
                    </div>
                    <div className="flex items-end justify-end gap-2">
                      {canUpload ? (
                        <Button size="sm" onClick={() => setUploadTarget(row.assignment)} className="px-3">
                          <UploadCloud className="h-3.5 w-3.5" aria-hidden /> {t('upload')}
                        </Button>
                      ) : (
                        <p className="text-[10px] text-muted-foreground">{closed ? t('deadlinePassed') : t('uploadDisabled')}</p>
                      )}
                    </div>
                  </div>

                  {/* Files */}
                  {row.files.length > 0 && (
                    <div className="border-t border-border divide-y divide-border px-5 py-4">
                      {row.files.map((file) => (
                        <div key={file.id} className="flex items-center gap-3">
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

                  {/* Feedback */}
                  {row.feedback && (
                    <div className="border-t border-border bg-muted/50 px-5 py-4">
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
                <div className="px-5 py-4 flex items-center justify-between gap-3 border-t border-border">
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

      {/* History */}
      {rows.some((r) => r.submission) && (
        <section aria-label={t('history')} className="mt-6">
          <div className="flex items-center gap-2">
            <SectionHeader title={t('history')} />
          </div>
          <Card className="mt-4 divide-y divide-border">
            {rows.filter((r) => r.submission).map((row) => (
              <div key={row.assignment.id} className="flex items-center gap-3 px-5 py-4">
                <FileIcon extension={row.files[0]?.file_extension} mimeType={row.files[0]?.mime_type} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground" dir="auto">{row.assignment.title}</p>
                  <p className="text-[10px] text-muted-foreground">{row.files.length} {t('files').toLowerCase()} · {formatDate(row.submission?.submitted_at, true)}</p>
                </div>
                {row.submission?.grade !== null && row.submission?.grade !== undefined && (
                  <span className="rounded-full bg-warning/10 px-2 py-0.5 text-[10px] font-bold text-warning-foreground">{row.submission.grade} / 20</span>
                )}
                <Badge className="bg-secondary text-secondary-foreground border border-border">{statusOf(row).label}</Badge>
              </div>
            ))}
          </Card>
        </section>
      )}

      {/* Upload modal */}
      <Modal open={!!uploadTarget} onClose={() => { setUploadTarget(null); }} title={uploadTarget ? `${t('upload')} — ${uploadTarget.title}` : ''}>
        {uploadTarget && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {t('deadline')} : {formatDate(uploadTarget.deadline, true)} · {t('maxSize')} : {uploadTarget.max_file_size_mb} Mo
            </p>
            <UploadFlow assignment={uploadTarget} onComplete={() => { setUploadTarget(null); push(t('uploadSuccess')); void load(); }} onError={(msg) => { push(msg, 'error'); }} />
          </div>
        )}
      </Modal>

      {/* Preview modal */}
      <Modal open={!!previewFile} onClose={() => setPreviewFile(null)} title={previewFile?.file_name ?? ''} maxWidth="max-w-3xl">
        {previewFile && <FilePreview file={previewFile} />}
      </Modal>
    </div>
  );
}

/**
 * Ensures a submission row exists before uploading files.
 */
function UploadFlow({
  assignment,
  onComplete,
  onError,
}: {
  assignment: Assignment;
  onComplete: () => void;
  onError: (msg: string) => void;
}) {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function ensure() {
      if (!profile) return;
      const { data: existing } = await supabase
        .from('submissions')
        .select('id')
        .eq('assignment_id', assignment.id)
        .eq('student_id', profile.id)
        .maybeSingle();
      if (cancelled) return;
      if (existing) {
        setSubmissionId(existing.id);
        setReady(true);
        return;
      }
      const { data, error } = await supabase
        .from('submissions')
        .insert({ assignment_id: assignment.id, student_id: profile.id, status: 'submitted' })
        .select('id')
        .single();
      if (cancelled) return;
      if (error || !data) {
        onError(error?.message ?? 'Impossible de créer la soumission.');
        return;
      }
      setSubmissionId(data.id);
      setReady(true);
    }
    void ensure();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment.id]);

  if (!ready || !submissionId) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
        <RefreshCw className="h-5 w-5 animate-spin" aria-hidden /> {t('loading')}
      </div>
    );
  }
  return <FileUpload assignment={assignment} submissionId={submissionId} onComplete={onComplete} onError={onError} />;
}
