import { CheckCircle2, Download, Clock3 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatBytes, formatDate } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui';

interface SubmissionReceiptProps {
  assignmentTitle: string;
  files: { name: string; size: number; extension: string | null; mimeType: string | null }[];
  submittedAt: string;
  onDownloadAll?: () => void;
  onDone?: () => void;
  className?: string;
}

/**
 * Submission Receipt — receipt-style confirmation after a successful submission.
 * Editorial, minimal: assignment title, file list, timestamp, download-all.
 * No gamification, no confetti, no fake stats.
 */
export function SubmissionReceipt({
  assignmentTitle,
  files,
  submittedAt,
  onDownloadAll,
  onDone,
  className,
}: SubmissionReceiptProps) {
  const { t } = useLanguage();
  const totalSize = files.reduce((acc, f) => acc + f.size, 0);

  return (
    <div className={cn('max-w-md mx-auto', className)}>
      <div className="flex flex-col gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-success text-success-foreground border border-success/20">
          <CheckCircle2 className="h-6 w-6" aria-hidden />
        </div>

        <div className="border border-border/60 rounded-lg bg-surface p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary">
                {t('uploadSuccess')}
              </p>
              <h3 className="mt-0.5 font-display text-lg font-bold tracking-tight text-foreground">
                {assignmentTitle}
              </h3>
            </div>
          </div>

          <div className="mt-4 border-t border-border/60 pt-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary mb-2">
              {t('files')} ({files.length})
            </p>
            <ul className="flex flex-col gap-1.5">
              {files.map((file, i) => (
                <li key={i} className="flex items-center gap-2.5 rounded-lg border border-border/60 bg-surface-alt px-3 py-2">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-surface border border-border/60 text-[10px] font-bold text-text-tertiary">
                    {file.extension?.toUpperCase() ?? 'FILE'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {file.name}
                    </p>
                    <p className="text-[10px] text-text-tertiary tabular-nums">
                      {formatBytes(file.size)}
                    </p>
                  </div>
                </li>
              ))}
              <li className="flex items-center justify-between gap-2.5 rounded-lg border border-border/60 bg-surface-alt px-3 py-2">
                <span className="text-sm font-semibold text-foreground tabular-nums">
                  {t('storageUsed')}
                </span>
                <span className="text-sm font-semibold text-foreground tabular-nums">
                  {formatBytes(totalSize)}
                </span>
              </li>
            </ul>
          </div>

          <div className="mt-4 border-t border-border/60 pt-4 flex items-center gap-3">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface border border-border/60 text-[10px] font-bold text-text-tertiary">
              <Clock3 className="h-3.5 w-3.5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">
                {t('submittedOn')}
              </p>
              <p className="text-[10px] text-text-tertiary tabular-nums">
                {formatDate(submittedAt, true)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 mt-2">
          {onDownloadAll && files.length > 0 && (
            <Button onClick={onDownloadAll} className="flex-1 btn-primary-soft">
              <Download className="h-4 w-4" aria-hidden /> {t('downloadZip')}
            </Button>
          )}
          <Button variant="outline" className="btn-minimal" flex-1 onClick={onDone}>
            {t('close')}
          </Button>
        </div>
      </div>
    </div>
  );
}
