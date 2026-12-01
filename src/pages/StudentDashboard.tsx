import { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  UploadCloud,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Star,
  MessageSquare,
  RefreshCw,
  Eye,
  Download,
  History,
  CalendarClock,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  StatCard,
  useToasts,
  Toasts,
} from '../components/ui';
import { FileUpload } from '../components/FileUpload';
import { FilePreview } from '../components/FilePreview';
import { FileIcon } from '../components/FileIcon';
import { formatBytes, formatDate, isOverdue, timeUntil } from '../lib/constants';
import { downloadFile } from '../lib/upload';
import type { Assignment, Submission, SubmissionFile, Feedback, AppSettings } from '../lib/types';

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
  const [uploadError, setUploadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError(null);
    try {
      const { data: assignments, error: aError } = await supabase
        .from('assignments')
        .select('*')
        .eq('class_id', profile.class_id ?? '')
        .order('deadline', { ascending: true, nullsFirst: false });
      if (aError) throw new Error(aError.message);

      const { data: submissions, error: sError } = await supabase
        .from('submissions')
        .select('*')
        .eq('student_id', profile.id);
      if (sError) throw new Error(sError.message);

      const submissionIds = (submissions ?? []).map((s) => s.id);
      let files: SubmissionFile[] = [];
      let feedbacks: Feedback[] = [];
      if (submissionIds.length > 0) {
        const { data: fData } = await supabase
          .from('submission_files')
          .select('*')
          .in('submission_id', submissionIds)
          .order('uploaded_at', { ascending: false });
        files = (fData ?? []) as SubmissionFile[];
        const { data: fbData } = await supabase
          .from('feedback')
          .select('*')
          .in('submission_id', submissionIds);
        feedbacks = (fbData ?? []) as Feedback[];
      }

      const { data: settingsData } = await supabase.from('app_settings').select('*');
      if (settingsData) {
        const map = Object.fromEntries(settingsData.map((s) => [s.key, s.value]));
        setSettings({
          max_file_size_mb: Number(map.max_file_size_mb ?? 50),
          allowed_extensions: Array.isArray(map.allowed_extensions) ? map.allowed_extensions : [],
          upload_enabled: map.upload_enabled !== false,
          class_name: String(map.class_name ?? 'Monssif Classroom'),
        });
      }

      const built: Row[] = (assignments ?? []).map((a) => {
        const sub = (submissions ?? []).find((s) => s.assignment_id === a.id) ?? null;
        return {
          assignment: a as Assignment,
          submission: sub as Submission | null,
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

  useEffect(() => {
    void load();
  }, [load]);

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
      if (isOverdue(row.assignment.deadline)) return { tone: 'late', label: t('late') };
      return { tone: 'pending', label: t('pending') };
    }
    if (row.submission.status === 'reviewed') return { tone: 'reviewed', label: t('reviewed') };
    if (row.submission.status === 'late') return { tone: 'late', label: t('late') };
    return { tone: 'submitted', label: t('submitted') };
  };

  const handleUploadComplete = () => {
    push(t('uploadSuccess'));
    setUploadTarget(null);
    setUploadError(null);
    void load();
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
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-violet-700 p-6 text-white shadow-lg shadow-brand-600/20 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-brand-200">{t('tagline')}</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t('welcome')}, <span dir="auto">{profile?.display_name}</span>
        </h1>
        <p className="mt-2 max-w-xl text-brand-100">
          {submitted}/{total} {t('totalSubmissions').toLowerCase()} · {reviewed} {t('reviewed').toLowerCase()}
        </p>
        <div className="mt-5 max-w-md">
          <div className="h-2.5 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-amber-400 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-xs font-semibold text-brand-100">{progress}%</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          icon={<FileText className="h-5 w-5" aria-hidden />}
          label={t('totalAssignments')}
          value={String(total)}
          accent="bg-brand-600"
        />
        <StatCard
          icon={<CheckCircle2 className="h-5 w-5" aria-hidden />}
          label={t('submitted')}
          value={String(submitted)}
          accent="bg-emerald-500"
        />
        <StatCard
          icon={<AlertTriangle className="h-5 w-5" aria-hidden />}
          label={t('late')}
          value={String(late + overdue)}
          accent="bg-red-500"
        />
        <StatCard
          icon={<Star className="h-5 w-5" aria-hidden />}
          label={t('grade')}
          value={avgGrade}
          sub={t('gradeOutOf')}
          accent="bg-amber-500"
        />
      </div>

      {!uploadsEnabled && (
        <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
          <p>{t('uploadDisabled')}</p>
        </div>
      )}

      {/* Assignments */}
      <section aria-label={t('assignments')}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-ink dark:text-white">
            {t('assignments')}
          </h2>
          <Button variant="ghost" size="sm" onClick={() => void load()}>
            <RefreshCw className="h-4 w-4" aria-hidden /> {t('retry')}
          </Button>
        </div>

        {rows.length === 0 ? (
          <Card>
            <EmptyState
              icon={<FileText className="h-8 w-8" aria-hidden />}
              title={t('noAssignments')}
              text={t('emptyStateText')}
            />
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {rows.map((row, i) => {
              const status = statusOf(row);
              const closed = isOverdue(row.assignment.deadline);
              const canUpload = uploadsEnabled && row.assignment.is_active && !closed;
              return (
                <Card key={row.assignment.id} className="animate-fade-up p-5" >
                  <div className="flex flex-col gap-4" style={{ animationDelay: `${i * 40}ms` }}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-lg font-bold text-ink dark:text-white" dir="auto">
                          {row.assignment.title}
                        </h3>
                        {row.assignment.description && (
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400" dir="auto">
                            {row.assignment.description}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock className="h-4 w-4" aria-hidden />
                            {t('deadline')} : {formatDate(row.assignment.deadline, true)}
                            {row.assignment.deadline && (
                              <span className={closed ? 'font-bold text-red-600 dark:text-red-400' : 'font-semibold'}>
                                ({timeUntil(row.assignment.deadline)})
                              </span>
                            )}
                          </span>
                          <span>
                            {t('maxSize')} : {row.assignment.max_file_size_mb} Mo
                          </span>
                        </div>
                      </div>
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </div>

                    {/* Files */}
                    {row.files.length > 0 && (
                      <ul className="flex flex-col gap-2">
                        {row.files.map((file) => (
                          <li
                            key={file.id}
                            className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2.5 dark:bg-night-3"
                          >
                            <FileIcon extension={file.file_extension} mimeType={file.mime_type} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-ink dark:text-white" dir="auto">
                                {file.file_name}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {formatBytes(file.file_size)} · {formatDate(file.uploaded_at, true)}
                              </p>
                            </div>
                            <button
                              onClick={() => setPreviewFile(file)}
                              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700/60"
                              aria-label={`${t('preview')} ${file.file_name}`}
                            >
                              <Eye className="h-5 w-5" aria-hidden />
                            </button>
                            <button
                              onClick={() => void handleDownload(file)}
                              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-700/60"
                              aria-label={`${t('download')} ${file.file_name}`}
                            >
                              <Download className="h-5 w-5" aria-hidden />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Feedback */}
                    {row.feedback && (
                      <div className="rounded-2xl border border-brand-100 bg-brand-50 p-4 dark:border-brand-500/20 dark:bg-brand-500/10">
                        <div className="flex flex-wrap items-center gap-2">
                          <MessageSquare className="h-4 w-4 text-brand-600 dark:text-brand-400" aria-hidden />
                          <p className="text-sm font-bold text-brand-800 dark:text-brand-200">{t('feedback')}</p>
                          {row.feedback.grade !== null && (
                            <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-bold text-white">
                              {row.feedback.grade} / 20
                            </span>
                          )}
                        </div>
                        {row.feedback.comment && (
                          <p className="mt-2 text-sm text-slate-700 dark:text-slate-200" dir="auto">
                            {row.feedback.comment}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      {row.submission ? (
                        canUpload ? (
                          <Button size="sm" onClick={() => setUploadTarget(row.assignment)}>
                            <RefreshCw className="h-4 w-4" aria-hidden /> {t('replace')}
                          </Button>
                        ) : (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {closed ? t('deadlinePassed') : t('uploadDisabled')}
                          </p>
                        )
                      ) : canUpload ? (
                        <Button size="sm" onClick={() => setUploadTarget(row.assignment)}>
                          <UploadCloud className="h-4 w-4" aria-hidden /> {t('upload')}
                        </Button>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {closed ? t('deadlinePassed') : t('uploadDisabled')}
                        </p>
                      )}
                      {row.submission && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Clock3 className="h-3.5 w-3.5" aria-hidden />
                          {t('submittedOn')} {formatDate(row.submission.submitted_at, true)}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* History */}
      {rows.some((r) => r.submission) && (
        <section aria-label={t('history')}>
          <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-ink dark:text-white">
            <History className="h-5 w-5 text-brand-600 dark:text-brand-400" aria-hidden />
            {t('history')}
          </h2>
          <Card className="divide-y divide-line dark:divide-night-line">
            {rows
              .filter((r) => r.submission)
              .map((row) => (
                <div key={row.assignment.id} className="flex items-center gap-3 px-5 py-4">
                  <FileIcon extension={row.files[0]?.file_extension} mimeType={row.files[0]?.mime_type} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink dark:text-white" dir="auto">
                      {row.assignment.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {row.files.length} {t('files').toLowerCase()} · {formatDate(row.submission?.submitted_at, true)}
                    </p>
                  </div>
                  {row.submission?.grade !== null && row.submission?.grade !== undefined && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                      {row.submission.grade} / 20
                    </span>
                  )}
                  <Badge tone={statusOf(row).tone}>{statusOf(row).label}</Badge>
                </div>
              ))}
          </Card>
        </section>
      )}

      {/* Upload modal */}
      <Modal
        open={!!uploadTarget}
        onClose={() => {
          setUploadTarget(null);
          setUploadError(null);
        }}
        title={uploadTarget ? `${t('upload')} — ${uploadTarget.title}` : ''}
      >
        {uploadTarget && (
          <div className="flex flex-col gap-4">
            {uploadError && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300" role="alert">
                {uploadError}
              </p>
            )}
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('deadline')} : {formatDate(uploadTarget.deadline, true)} · {t('maxSize')} : {uploadTarget.max_file_size_mb} Mo
            </p>
            <UploadFlow
              assignment={uploadTarget}
              onComplete={handleUploadComplete}
              onError={setUploadError}
            />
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
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignment.id]);

  if (!ready || !submissionId) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin" aria-hidden /> Préparation…
      </div>
    );
  }
  return <FileUpload assignment={assignment} submissionId={submissionId} onComplete={onComplete} onError={onError} />;
}
