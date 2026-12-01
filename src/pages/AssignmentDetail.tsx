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
import { FileUpload } from '@/components/FileUpload';
import { FileSpine } from '@/components/FileSpine';
import { SubmissionReceipt } from '@/components/SubmissionReceipt';
import { formatDate, isOverdue } from '@/lib/constants';
import type { Assignment, Submission, SubmissionFile } from '@/lib/types';

export function AssignmentDetail() {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { toasts, push } = useToasts();
  const { id } = useParams();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [files, setFiles] = useState<SubmissionFile[]>([]);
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
  const canSubmit = isStudent && Boolean(assignment?.is_active) && !isOverdueAssignment && !submission;
  const canReplace = isStudent && Boolean(submission);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [{ data: aData, error: aError }, { data: sData }] = await Promise.all([
        supabase.from('assignments').select('*').eq('id', id).single(),
        supabase
          .from('submissions')
          .select('*')
          .eq('assignment_id', id)
          .eq('student_id', profile?.id ?? '')
          .maybeSingle(),
      ]);
      if (aError) throw new Error(aError.message);
      setAssignment(aData as Assignment);
      setSubmission(sData as Submission | null);

      if (sData) {
        const { data: fData } = await supabase
          .from('submission_files')
          .select('*')
          .eq('submission_id', sData.id)
          .order('uploaded_at', { ascending: true });
        setFiles((fData ?? []) as SubmissionFile[]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t('errorGeneric'));
    } finally {
      setLoading(false);
    }
  }, [id, profile?.id, t]);

  useEffect(() => { void load(); }, [load]);

  const ensureSubmission = useCallback(async (): Promise<string | null> => {
    if (!profile || !assignment) return null;
    if (submission) return submission.id;

    const { data: existing } = await supabase
      .from('submissions')
      .select('id')
      .eq('assignment_id', assignment.id)
      .eq('student_id', profile.id)
      .maybeSingle();

    if (existing) {
      setSubmission(existing as Submission);
      return existing.id;
    }

    const { data: newSub, error: createError } = await supabase
      .from('submissions')
      .insert({
        assignment_id: assignment.id,
        student_id: profile.id,
        status: 'submitted',
      })
      .select('id')
      .single();

    if (createError) {
      push(createError.message, 'error');
      return null;
    }

    const newSubmission = newSub as Submission;
    setSubmission(newSubmission);
    return newSubmission.id;
  }, [assignment, profile, submission, push]);

  const handleUploadComplete = async () => {
    setShowUpload(false);
    setShowReceipt(true);
    setReceiptData({
      assignmentTitle: assignment?.title ?? '',
      files: files.map((f) => ({
        name: f.file_name,
        size: f.file_size,
        extension: f.file_extension,
        mimeType: f.mime_type,
      })),
      submittedAt: new Date().toISOString(),
    });
    void load();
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
                value: `${assignment.max_file_size_mb} Mo`,
                tone: 'default',
              },
              {
                label: t('filesLower'),
                value: assignment.allowed_extensions.join(', '),
                tone: 'default',
              },
            ]}
          />
        </div>
        <div className="sm:col-span-4 lg:col-span-3 flex flex-col gap-3">
          {canSubmit && (
            <Button onClick={async () => {
              const subId = await ensureSubmission();
              if (subId) setShowUpload(true);
            }} className="w-full">
              <Plus className="h-4 w-4" aria-hidden /> {t('upload')}
            </Button>
          )}
          {canReplace && (
            <Button variant="outline" onClick={() => setShowUpload(true)} className="w-full">
              {t('replace')}
            </Button>
          )}
          {!canSubmit && !canReplace && (
            <Button variant="outline" disabled className="w-full">
              {closed ? t('closed') : t('upload')}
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
          {submission && (
            <FileUpload
              assignment={assignment}
              submissionId={submission.id}
              onComplete={handleUploadComplete}
              onError={handleUploadError}
            />
          )}
        </div>
      </Modal>
    </div>
  );
}