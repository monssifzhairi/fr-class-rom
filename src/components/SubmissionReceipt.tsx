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
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-success text-success-foreground shadow-lg shadow-success/25">
          <CheckCircle2 className="h-7 w-7" aria-hidden />
        </div>

        <div className="border border-border/60 rounded-xl bg-card p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {t('uploadSuccess')}
              </p>
              <h3 className="mt-0.5 font-display text-lg font-bold tracking-tight text-foreground" dir="auto">
                {assignmentTitle}
              </h3>
            </div>
          </div>

          <div className="mt-4 border-t border-border/60 pt-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
              {t('files')} ({files.length})
            </p>
            <ul className="flex flex-col gap-1.5">
              {files.map((file, i) => (
                <li key={i} className="flex items-center gap-2.5 rounded-lg border border-border/60 bg-secondary/40 px-3 py-2">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-secondary text-[10px] font-bold text-muted-foreground">
                    {file.extension?.toUpperCase() ?? 'FILE'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground" dir="auto">
                      {file.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground tabular-nums">
                      {formatBytes(file.size)}
                    </p>
                  </div>
                </li>
              ))}
              <li className="flex items-center justify-between gap-2.5 rounded-lg border border-border/60 bg-secondary/30 px-3 py-2">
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
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-muted-foreground">
              <Clock3 className="h-3.5 w-3.5" aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">
                {t('submittedOn')}
              </p>
              <p className="text-[10px] text-muted-foreground tabular-nums">
                {formatDate(submittedAt, true)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 mt-2">
          {onDownloadAll && files.length > 0 && (
            <Button onClick={onDownloadAll} className="flex-1">
              <Download className="h-4 w-4" aria-hidden /> {t('downloadZip')}
            </Button>
          )}
          <Button variant="outline" onClick={onDone} className="flex-1">
            {t('close')}
          </Button>
        </div>
      </div>
    </div>
  );
}