import { useCallback, useRef, useState } from 'react';
import { UploadCloud, X, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { validateFile, formatBytes, safeFileName, getFileExtension } from '../lib/constants';
import { uploadFileWithProgress } from '../lib/upload';
import { supabase, STORAGE_BUCKET } from '../lib/supabase';
import { Button, ProgressBar } from './ui';
import { FileIcon } from './FileIcon';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import type { Assignment } from '../lib/types';

interface PendingFile {
  file: File;
  error: string | null;
  progress: number;
  status: 'ready' | 'uploading' | 'done' | 'error';
}

export interface UploadResult {
  uploaded: number;
  failed: number;
}

export interface SubmissionTarget {
  id: string;
  /** True when this upload session created the submission. */
  created: boolean;
}

function fileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function uniqueStorageName(originalName: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}_${random}_${safeFileName(originalName)}`;
}

export function FileUpload({
  assignment,
  submissionId,
  ensureSubmissionId,
  onComplete,
  onError,
}: {
  assignment: Assignment;
  submissionId?: string;
  /** Lazily create the submission only when the user actually sends files. */
  ensureSubmissionId?: () => Promise<SubmissionTarget | null>;
  onComplete: (result: UploadResult) => void;
  onError: (msg: string) => void;
}) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadingRef = useRef(false);
  const resolvedSubmissionRef = useRef<SubmissionTarget | null>(
    submissionId ? { id: submissionId, created: false } : null,
  );

  const maxSizeMb = assignment.max_file_size_mb;
  const allowed = assignment.allowed_extensions;

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      setPending((prev) => {
        const seen = new Set(prev.map((p) => fileKey(p.file)));
        const additions: PendingFile[] = [];
        for (const file of list) {
          const key = fileKey(file);
          if (seen.has(key)) continue;
          seen.add(key);
          additions.push({
            file,
            error: validateFile(file, allowed, maxSizeMb),
            progress: 0,
            status: 'ready',
          });
        }
        return [...prev, ...additions];
      });
    },
    [allowed, maxSizeMb],
  );

  const removeFile = (index: number) => {
    if (uploadingRef.current) return;
    setPending((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (!user || uploadingRef.current) return;

    // Retry failed uploads, but never retry files that failed client-side
    // validation (wrong extension, MIME, empty or oversized).
    const targetIndices = pending
      .map((p, index) => ({ p, index }))
      .filter(({ p }) => p.status === 'error' || (p.status === 'ready' && !p.error))
      .map(({ index }) => index);
    if (targetIndices.length === 0) return;

    uploadingRef.current = true;
    setUploading(true);

    let target = resolvedSubmissionRef.current;
    if (!target && ensureSubmissionId) {
      try {
        target = await ensureSubmissionId();
      } catch {
        target = null;
      }
      if (target) resolvedSubmissionRef.current = target;
    }
    if (!target) {
      uploadingRef.current = false;
      setUploading(false);
      onError(t('errorGeneric'));
      return;
    }

    let uploaded = 0;
    let failed = 0;

    for (const index of targetIndices) {
      const item = pending[index];
      if (!item) continue;
      setPending((prev) =>
        prev.map((p, i) =>
          i === index ? { ...p, status: 'uploading', error: null, progress: 0 } : p,
        ),
      );

      const storagePath = `${user.id}/${target.id}/${uniqueStorageName(item.file.name)}`;
      const { error } = await uploadFileWithProgress(item.file, storagePath, (percent) => {
        setPending((prev) =>
          prev.map((p, i) => (i === index ? { ...p, progress: percent } : p)),
        );
      });

      if (error) {
        failed += 1;
        setPending((prev) =>
          prev.map((p, i) => (i === index ? { ...p, status: 'error', error } : p)),
        );
        continue;
      }

      const { error: dbError } = await supabase.from('submission_files').insert({
        submission_id: target.id,
        file_name: item.file.name,
        file_path: storagePath,
        file_size: item.file.size,
        mime_type: item.file.type || null,
        file_extension: getFileExtension(item.file.name),
      });

      if (dbError) {
        failed += 1;
        // Do not leave an orphaned object in the private bucket.
        await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
        setPending((prev) =>
          prev.map((p, i) =>
            i === index ? { ...p, status: 'error', error: dbError.message } : p,
          ),
        );
        continue;
      }

      uploaded += 1;
      setPending((prev) =>
        prev.map((p, i) =>
          i === index ? { ...p, status: 'done', progress: 100, error: null } : p,
        ),
      );
    }

    // If this session created an empty submission but every file failed, remove
    // it so the student does not appear to have submitted nothing.
    if (uploaded === 0 && target.created) {
      const { count } = await supabase
        .from('submission_files')
        .select('id', { count: 'exact', head: true })
        .eq('submission_id', target.id);
      if (count === 0) {
        await supabase
          .from('submissions')
          .delete()
          .eq('id', target.id)
          .eq('student_id', user.id);
        resolvedSubmissionRef.current = null;
      }
    }

    uploadingRef.current = false;
    setUploading(false);

    if (failed > 0) {
      onError(
        `${failed} fichier${failed > 1 ? 's' : ''} n’ont pas pu être envoyés. ${uploaded > 0 ? `${uploaded} fichier${uploaded > 1 ? 's' : ''} envoyé${uploaded > 1 ? 's' : ''}.` : ''}`.trim(),
      );
    }
    if (uploaded > 0) {
      onComplete({ uploaded, failed });
    }
  };

  const retryable = pending.some((p) => p.status === 'error');
  const hasValid = pending.some(
    (p) => p.status === 'error' || (p.status === 'ready' && !p.error),
  );
  const allDone = pending.length > 0 && pending.every((p) => p.status === 'done');

  return (
    <div className="flex flex-col gap-4">
      <div
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors sm:px-6 sm:py-10 ${
          dragOver ? 'border-primary bg-primary/10' : 'border-border bg-secondary'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploadingRef.current) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (!uploadingRef.current && e.dataTransfer.files.length) {
            addFiles(e.dataTransfer.files);
          }
        }}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
          <UploadCloud className="h-7 w-7" aria-hidden />
        </div>
        <p className="text-sm font-semibold text-foreground">{t('dropFiles')}</p>
        <p className="text-xs text-muted-foreground">
          {t('allowedFormats')} : {allowed.map((e) => `.${e}`).join(', ')} · {t('maxSize')} {maxSizeMb} Mo
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          {t('addFiles')}
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          accept={allowed.map((e) => `.${e}`).join(',')}
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {pending.length > 0 && (
        <ul className="flex flex-col gap-2">
          {pending.map((item, i) => (
            <li
              key={`${fileKey(item.file)}-${i}`}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
            >
              <FileIcon
                extension={getFileExtension(item.file.name)}
                mimeType={item.file.type}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground" dir="auto">
                  {item.file.name}
                </p>
                <p className="text-xs text-muted-foreground">{formatBytes(item.file.size)}</p>
                {item.status === 'uploading' && <ProgressBar value={item.progress} className="mt-2" />}
                {item.error && (
                  <p
                    className="mt-1 flex items-start gap-1 text-xs text-destructive"
                    role="alert"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {item.error}
                  </p>
                )}
                {item.status === 'done' && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-success">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {t('submitted')}
                  </p>
                )}
              </div>
              {item.status === 'uploading' ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" aria-hidden />
              ) : (
                <button
                  type="button"
                  onClick={() => removeFile(i)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent/50 hover:text-destructive disabled:opacity-40"
                  aria-label={`${t('remove')} ${item.file.name}`}
                  disabled={uploading}
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {hasValid && (
          <Button onClick={() => void handleUpload()} loading={uploading} disabled={uploading}>
            <UploadCloud className="h-4 w-4" aria-hidden />
            {uploading ? t('uploadProgress') : retryable ? t('retry') : t('upload')}
          </Button>
        )}
        {allDone && !uploading && (
          <p className="flex items-center gap-1.5 text-sm font-semibold text-success">
            <CheckCircle2 className="h-5 w-5" aria-hidden /> {t('uploadSuccess')}
          </p>
        )}
      </div>
    </div>
  );
}