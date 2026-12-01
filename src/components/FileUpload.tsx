import { useCallback, useRef, useState } from 'react';
import { UploadCloud, X, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { validateFile, formatBytes } from '../lib/constants';
import { uploadFileWithProgress } from '../lib/upload';
import { supabase, STORAGE_BUCKET } from '../lib/supabase';
import { safeFileName, getFileExtension } from '../lib/constants';
import { Button, ProgressBar } from './ui';
import { FileIcon } from './FileIcon';
import { useAuth } from '../contexts/AuthContext';
import type { Assignment } from '../lib/types';

interface PendingFile {
  file: File;
  error: string | null;
  progress: number;
  status: 'ready' | 'uploading' | 'done' | 'error';
}

export function FileUpload({
  assignment,
  submissionId,
  onComplete,
  onError,
}: {
  assignment: Assignment;
  submissionId: string;
  onComplete: () => void;
  onError: (msg: string) => void;
}) {
  const { user } = useAuth();
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const maxSizeMb = assignment.max_file_size_mb;
  const allowed = assignment.allowed_extensions;

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      setPending((prev) => [
        ...prev,
        ...list.map((file) => ({
          file,
          error: validateFile(file, allowed, maxSizeMb),
          progress: 0,
          status: 'ready' as const,
        })),
      ]);
    },
    [allowed, maxSizeMb],
  );

  const removeFile = (index: number) => {
    setPending((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (!user) return;
    const valid = pending.filter((p) => !p.error && p.status !== 'done');
    if (valid.length === 0) return;
    setUploading(true);

    for (const item of valid) {
      const idx = pending.indexOf(item);
      setPending((prev) => prev.map((p, i) => (i === idx ? { ...p, status: 'uploading' } : p)));
      const uniqueName = `${Date.now()}_${safeFileName(item.file.name)}`;
      const storagePath = `${user.id}/${submissionId}/${uniqueName}`;
      const { error } = await uploadFileWithProgress(item.file, storagePath, (percent) => {
        setPending((prev) => prev.map((p, i) => (i === idx ? { ...p, progress: percent } : p)));
      });
      if (error) {
        setPending((prev) => prev.map((p, i) => (i === idx ? { ...p, status: 'error', error } : p)));
        onError(`${item.file.name} : ${error}`);
        continue;
      }
      const { error: dbError } = await supabase.from('submission_files').insert({
        submission_id: submissionId,
        file_name: item.file.name,
        file_path: storagePath,
        file_size: item.file.size,
        mime_type: item.file.type || null,
        file_extension: getFileExtension(item.file.name),
      });
      if (dbError) {
        await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
        setPending((prev) =>
          prev.map((p, i) => (i === idx ? { ...p, status: 'error', error: dbError.message } : p)),
        );
        onError(`${item.file.name} : ${dbError.message}`);
        continue;
      }
      setPending((prev) => prev.map((p, i) => (i === idx ? { ...p, status: 'done', progress: 100 } : p)));
    }
    setUploading(false);
    onComplete();
  };

  const hasValid = pending.some((p) => !p.error && p.status !== 'done');
  const allDone = pending.length > 0 && pending.every((p) => p.status === 'done' || p.error);

  return (
    <div className="flex flex-col gap-4">
      <div
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragOver
            ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
            : 'border-line bg-surface-2 dark:border-night-line dark:bg-night-3'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
        }}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25">
          <UploadCloud className="h-7 w-7" aria-hidden />
        </div>
        <p className="text-sm font-semibold text-ink dark:text-white">
          Glissez vos fichiers ici ou cliquez pour parcourir
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Formats acceptés : {allowed.map((e) => `.${e}`).join(', ')} · Max {maxSizeMb} Mo / fichier
        </p>
        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
          Ajouter des fichiers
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
              key={`${item.file.name}-${i}`}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 dark:border-night-line dark:bg-night-2"
            >
              <FileIcon extension={getFileExtension(item.file.name)} mimeType={item.file.type} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink dark:text-white" dir="auto">
                  {item.file.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{formatBytes(item.file.size)}</p>
                {item.status === 'uploading' && <ProgressBar value={item.progress} className="mt-2" />}
                {item.error && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-red-600 dark:text-red-400" role="alert">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {item.error}
                  </p>
                )}
                {item.status === 'done' && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Envoyé
                  </p>
                )}
              </div>
              {item.status === 'uploading' ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand-500" aria-hidden />
              ) : (
                <button
                  onClick={() => removeFile(i)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                  aria-label={`Retirer ${item.file.name}`}
                  disabled={uploading}
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-center justify-end gap-2">
        {hasValid && (
          <Button onClick={handleUpload} loading={uploading} disabled={uploading}>
            <UploadCloud className="h-4 w-4" aria-hidden />
            {uploading ? 'Envoi en cours…' : 'Envoyer les fichiers'}
          </Button>
        )}
        {allDone && !uploading && (
          <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" aria-hidden /> Tous les fichiers ont été envoyés.
          </p>
        )}
      </div>
    </div>
  );
}
