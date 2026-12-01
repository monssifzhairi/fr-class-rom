import { useEffect, useState } from 'react';
import { Download, Eye, Loader2, FileText } from 'lucide-react';
import { createSignedUrl, downloadFile } from '../lib/upload';
import { formatBytes } from '../lib/constants';
import { FileIcon } from './FileIcon';
import { Button } from './ui';
import type { SubmissionFile } from '../lib/types';

export function FilePreview({ file }: { file: SubmissionFile }) {
  const [url, setUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const ext = (file.file_extension ?? '').toLowerCase();
  const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext);
  const isPdf = ext === 'pdf';
  const isVideo = ['mp4', 'mov'].includes(ext);
  const isText = ext === 'txt';

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      const signed = await createSignedUrl(file.file_path);
      if (cancelled) return;
      if (!signed) {
        setError('Aperçu indisponible.');
        setLoading(false);
        return;
      }
      setUrl(signed);
      if (isText) {
        try {
          const res = await fetch(signed);
          const text = await res.text();
          if (!cancelled) setTextContent(text.slice(0, 20000));
        } catch {
          if (!cancelled) setError('Impossible de lire ce fichier texte.');
        }
      }
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadFile(file.file_path, file.file_name);
    } catch {
      setError('Téléchargement impossible.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line dark:border-night-line">
      <div className="flex items-center gap-3 border-b border-line bg-surface-2 px-4 py-3 dark:border-night-line dark:bg-night-3">
        <FileIcon extension={ext} mimeType={file.mime_type} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-ink dark:text-white" dir="auto">
            {file.file_name}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatBytes(file.file_size)}
            {file.mime_type ? ` · ${file.mime_type}` : ''}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleDownload} loading={downloading}>
          <Download className="h-4 w-4" aria-hidden /> Télécharger
        </Button>
      </div>

      <div className="bg-white dark:bg-night-2">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Chargement de l’aperçu…
          </div>
        ) : error ? (
          <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-red-600 dark:text-red-400">
            <FileText className="h-5 w-5" aria-hidden /> {error}
          </div>
        ) : isImage && url ? (
          <img src={url} alt={file.file_name} className="max-h-96 w-full object-contain" loading="lazy" />
        ) : isPdf && url ? (
          <iframe
            src={url}
            title={file.file_name}
            className="h-96 w-full"
            sandbox="allow-same-origin"
          />
        ) : isVideo && url ? (
          <video src={url} controls className="max-h-96 w-full" preload="metadata" />
        ) : isText && textContent !== null ? (
          <pre
            className="max-h-80 overflow-auto whitespace-pre-wrap px-4 py-3 text-sm text-slate-700 dark:text-slate-200"
            dir="auto"
          >
            {textContent}
          </pre>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
            <Eye className="h-6 w-6 text-slate-400" aria-hidden />
            <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Aperçu non disponible pour ce format. Téléchargez le fichier pour le consulter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
