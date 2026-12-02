import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, FileText } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  Section,
  TallyStrip,
  useToasts,
  Toasts,
} from '@/components/ui';
import { FileUpload, type SubmissionTarget } from '@/components/FileUpload';
import { FileSpine } from '@/components/FileSpine';
import { SubmissionReceipt } from '@/components/SubmissionReceipt';
import {
  ALLOWED_EXTENSIONS,
  DEFAULT_MAX_FILE_SIZE_MB,
  formatDate,
  isOverdue,
} from '@/lib/constants';
import type { AppSettings, Assignment, Submission, SubmissionFile } from '@/lib/types';

export function AssignmentDetail() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { toasts, push } = useToasts();
  const { id } = useParams();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [files, setFiles] = useState<SubmissionFile[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState<{
    assignmentTitle: string;
    files: { name: string; size: number; extension: string | null; mimeType: string | null }[];
    submittedAt: string;
  } | null>(null);

  const isStudent = profile?.role === 'student';
  const isOverdueAssignment = assignment ? isOverdue(assignment.deadline) : false;
  const uploadsEnabled = settings?.upload_enabled !== false;
  const globalMaxSize = settings?.max_file_size_mb ?? DEFAULT_MAX_FILE_SIZE_MB;
  const globalAllowedExtensions = settings?.allowed_extensions ?? [...ALLOWED_EXTENSIONS];
  const effectiveAssignment: Assignment | null = assignment
    ? {
        ...assignment,
        max_file_size_mb: Math.min(assignment.max_file_size_mb, globalMaxSize),
        allowed_extensions: assignment.allowed_extensions.filter((ext) =>
          globalAllowedExtensions.includes(ext),
        ),
      }
    : null;
  const canSubmit =
    isStudent &&
    Boolean(effectiveAssignment?.is_active) &&
    !isOverdueAssignment &&
    uploadsEnabled &&
    !submission &&
    (effectiveAssignment?.allowed_extensions.length ?? 0) > 0;
  const canReplace =
    isStudent &&
    Boolean(submission) &&
    Boolean(effectiveAssignment?.is_active) &&
    !isOverdueAssignment &&
    uploadsEnabled &&
    (effectiveAssignment?.allowed_extensions.length ?? 0) > 0;

  const load = useCallback(
    async (silent = false) => {
      if (!id) return null;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const [{ data: aData, error: aError }, { data: sData }, settingsRes] =
          await Promise.all([
            supabase.from('assignments').select('*').eq('id', id).single(),
            supabase
              .from('submissions')
              .select('*')
              .eq('assignment_id', id)
              .eq('student_id', profile?.id ?? '')
              .maybeSingle(),
            supabase.from('app_settings').select('*'),
          ]);
        if (aError) throw new Error(aError.message);
        setAssignment(aData as Assignment);
        setSubmission(sData as Submission | null);

        const settingsMap = Object.fromEntries(
          (settingsRes.data ?? []).map((row) => [row.key, row.value]),
        );
        setSettings({
          max_file_size_mb: Number(settingsMap.max_file_size_mb ?? DEFAULT_MAX_FILE_SIZE_MB),
          allowed_extensions: Array.isArray(settingsMap.allowed_extensions)
            ? settingsMap.allowed_extensions.map(String)
            : [...ALLOWED_EXTENSIONS],
          upload_enabled: settingsMap.upload_enabled !== false,
          class_name: String(settingsMap.class_name ?? 'Monssif Classroom'),
        });

        let loadedFiles: SubmissionFile[] = [];
        if (sData) {
          const { data: fData } = await supabase
            .from('submission_files')
            .select('*')
            .eq('submission_id', sData.id)
            .order('uploaded_at', { ascending: true });
          loadedFiles = (fData ?? []) as SubmissionFile[];
        }
        setFiles(loadedFiles);
        return { submission: (sData as Submission | null) ?? null, files: loadedFiles };
      } catch (e) {
        setError(e instanceof Error ? e.message : t('errorGeneric'));
        return null;
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id, profile?.id, t],
  );

  useEffect(() => { void load(); }, [load]);

  const ensureSubmission = useCallback(async (): Promise<SubmissionTarget | null> => {
    if (!profile || !assignment) return null;
    if (submission) return { id: submission.id, created: false };

    const findExisting = async () => {
      const { data } = await supabase
        .from('submissions')
        .select('*')
        .eq('assignment_id', assignment.id)
        .eq('student_id', profile.id)
        .maybeSingle();
      return (data as Submission | null) ?? null;
    };

    const existing = await findExisting();
    if (existing) {
      setSubmission(existing);
      return { id: existing.id, created: false };
    }

    const { data: newSub, error: createError } = await supabase
      .from('submissions')
      .insert({
        assignment_id: assignment.id,
        student_id: profile.id,
        status: 'submitted',
      })
      .select('*')
      .single();

    if (!createError && newSub) {
      const created = newSub as Submission;
      setSubmission(created);
      return { id: created.id, created: true };
    }

    // Another tab may have created it between the lookup and insert.
    const raced = await findExisting();
    if (raced) {
      setSubmission(raced);
      return { id: raced.id, created: false };
    }

    push(createError?.message ?? t('errorGeneric'), 'error');
    return null;
  }, [assignment, profile, submission, push, t]);

  const handleUploadComplete = async ({ failed }: { uploaded: number; failed: number }) => {
    if (failed > 0) {
      // Keep the modal open so failed files can be retried.
      void load(true);
      return;
    }
    const latest = await load(true);
    setShowUpload(false);
    setReceiptData({
      assignmentTitle: assignment?.title ?? '',
      files: (latest?.files ?? []).map((f) => ({
        name: f.file_name,
        size: f.file_size,
        extension: f.file_extension,
        mimeType: f.mime_type,
      })),
      submittedAt: latest?.submission?.submitted_at ?? new Date().toISOString(),
    });
    setShowReceipt(true);
  };

  const handleUploadError = (msg: string) => {
    push(msg, 'error');
  };

  const handleDownload = async (file: SubmissionFile) => {
    const { data, error } = await supabase.storage
      .from('submissions')
      .createSignedUrl(file.file_path, 3600);
    if (error || !data?.signedUrl) return;
    const signedUrl = data.signedUrl;
    const response = await fetch(signedUrl);
    if (!response.ok) return;
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = file.file_name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(objectUrl);
  };

  if (loading) return <LoadingState />;
  if (error || !assignment) return <ErrorState message={error ?? t('notFound')} onRetry={() => void load()} />;

  const closed = isOverdueAssignment || !assignment.is_active;

  return (
    <div className="flex flex-col gap-5">
      <Toasts toasts={toasts} />

      {/* Page header */}
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {assignment.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground" dir="auto">
          {assignment.description ?? t('noFile')}
        </p>
      </div>

      {/* Assignment meta + action */}
      <div className="grid gap-4 sm:grid-cols-12">
        <div className="sm:col-span-8 lg:col-span-9">
          <TallyStrip
            items={[
              {
                label: t('deadline'),
                value: assignment.deadline ? formatDate(assignment.deadline, true) : '—',
                tone: closed ? 'destructive' : 'default',
              },
              {
                label: t('status'),
                value: closed ? t('closed') : t('open'),
                tone: closed ? 'destructive' : 'success',
              },
              {
                label: t('maxFileSize'),
                value: `${effectiveAssignment?.max_file_size_mb ?? assignment.max_file_size_mb} Mo`,
                tone: 'default',
              },
              {
                label: t('filesLower'),
                value: (effectiveAssignment?.allowed_extensions ?? assignment.allowed_extensions).join(', '),
                tone: 'default',
              },
            ]}
          />
        </div>
        <div className="sm:col-span-4 lg:col-span-3 flex flex-col gap-3">
          {(canSubmit || canReplace) && (
            <Button
              variant={canReplace ? 'outline' : 'default'}
              onClick={() => setShowUpload(true)}
              className="w-full"
            >
              <Plus className="h-4 w-4" aria-hidden /> {canReplace ? t('replace') : t('upload')}
            </Button>
          )}
          {!canSubmit && !canReplace && (
            <Button variant="outline" disabled className="w-full">
              {closed ? t('closed') : t('uploadDisabled')}
            </Button>
          )}
        </div>
      </div>

      {/* Files section */}
      <Section title={t('files')} subtitle={files.length.toString()}>
        {files.length === 0 ? (
          <Card className="p-8 text-center">
            <EmptyState
              icon={<FileText className="h-6 w-6" aria-hidden />}
              title={t('noFile')}
              text={canSubmit ? t('dropFiles') : t('deadlinePassed')}
            />
          </Card>
        ) : (
          <FileSpine
            items={files.map((f) => ({
              id: f.id,
              name: f.file_name,
              extension: f.file_extension,
              mimeType: f.mime_type,
              size: f.file_size,
              status: 'done' as const,
              onDownload: () => handleDownload(f),
            }))}
          />
        )}
      </Section>

      {/* Submission receipt */}
      {showReceipt && receiptData && (
        <SubmissionReceipt
          assignmentTitle={receiptData.assignmentTitle}
          files={receiptData.files}
          submittedAt={receiptData.submittedAt}
          onDone={() => {
            setShowReceipt(false);
            setReceiptData(null);
          }}
        />
      )}

      {/* Upload modal */}
      <Modal
        open={showUpload}
        onClose={() => setShowUpload(false)}
        title={submission ? t('replace') : t('upload')}
        maxWidth="max-w-lg"
      >
        <div className="flex flex-col gap-3">
          {effectiveAssignment && (
            <FileUpload
              key={`${effectiveAssignment.id}-${submission?.id ?? 'new'}`}
              assignment={effectiveAssignment}
              ensureSubmissionId={ensureSubmission}
              onComplete={handleUploadComplete}
              onError={handleUploadError}
            />
          )}
        </div>
      </Modal>
    </div>
  );
}