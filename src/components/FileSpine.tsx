import { type ReactNode } from 'react';
import { Download, Eye, X, Loader2, CheckCircle2, AlertCircle, FileText, FileImage, FileVideo, File, Presentation } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatBytes } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface FileSpineItem {
  id: string;
  name: string;
  extension: string | null;
  mimeType: string | null;
  size: number;
  status: 'ready' | 'uploading' | 'done' | 'error';
  error?: string | null;
  progress?: number;
  onDownload?: (id: string) => void;
  onPreview?: (id: string) => void;
  onRemove?: (id: string) => void;
  removable?: boolean;
  disableActions?: boolean;
}

interface FileSpineProps {
  items: FileSpineItem[];
  className?: string;
}

/**
 * File Spine — compact file list with icons, sizes, status, and actions.
 * Hairline borders, no cards, minimal decoration.
 */
export function FileSpine({ items, className }: FileSpineProps) {
  const { t } = useLanguage();

  if (items.length === 0) return null;

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {items.map((item) => (
        <div
          key={item.id}
          className={cn(
            'flex items-center gap-3 px-3 py-2.5 rounded-lg border border-border/60 bg-surface hover:bg-surface-alt transition-colors',
            item.status === 'error' && 'border-destructive/20 bg-destructive/5',
          )}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg">
            {item.status === 'done' ? (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
              </div>
            ) : item.status === 'error' ? (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden />
              </div>
            ) : item.status === 'uploading' ? (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden style={{ animationDuration: '0.8s' }} />
              </div>
            ) : (
              <FileIcon extension={item.extension} mimeType={item.mimeType} size="sm" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {item.name}
            </p>
            <p className="text-[10px] text-text-tertiary tabular-nums">
              {formatBytes(item.size)}
            </p>
          </div>
          {item.status === 'uploading' && item.progress !== undefined && (
            <div className="shrink-0 w-24">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-alt">
                <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${item.progress}%` }} />
              </div>
              <p className="text-[10px] text-text-tertiary tabular-nums mt-0.5">{item.progress}%</p>
            </div>
          )}
          {item.status === 'error' && item.error && (
            <span className="shrink-0 text-[10px] text-destructive" title={item.error}>
              {t('uploadError')}
            </span>
          )}
          {!item.disableActions && (
            <div className="flex items-center gap-1.5 shrink-0">
              {item.onPreview && item.status === 'done' && (
                <button
                  onClick={() => item.onPreview!(item.id)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-text-tertiary hover:bg-surface-alt hover:text-foreground transition-colors"
                  aria-label={`${t('preview')} ${item.name}`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden />
                </button>
              )}
              {item.onDownload && item.status === 'done' && (
                <button
                  onClick={() => item.onDownload!(item.id)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-text-tertiary hover:bg-surface-alt hover:text-foreground transition-colors"
                  aria-label={`${t('download')} ${item.name}`}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden />
                </button>
              )}
              {item.removable && item.onRemove && item.status !== 'done' && item.status !== 'uploading' && (
                <button
                  onClick={() => item.onRemove!(item.id)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-text-tertiary hover:bg-destructive/5 hover:text-destructive transition-colors"
                  aria-label={`Retirer ${item.name}`}
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function FileIcon({ extension, mimeType, size = 'md' }: { extension?: string | null; mimeType?: string | null; size?: 'sm' | 'md' | 'lg' }) {
  const ext = (extension ?? '').toLowerCase();
  const sizes = { sm: 'h-7 w-7', md: 'h-9 w-9', lg: 'h-11 w-11' };
  const iconSizes = { sm: 'h-3.5 w-3.5', md: 'h-4 w-4', lg: 'h-5 w-5' };

  let bg = 'bg-surface-alt text-text-tertiary border border-border/60';
  let icon: ReactNode = null;

  if (ext === 'pdf') {
    bg = 'bg-destructive/10 text-destructive border border-destructive/20';
    icon = <FileText className={iconSizes[size]} aria-hidden />;
  } else if (['ppt', 'pptx'].includes(ext)) {
    bg = 'bg-warning/10 text-warning border border-warning/20';
    icon = <Presentation className={iconSizes[size]} aria-hidden />;
  } else if (['doc', 'docx'].includes(ext)) {
    bg = 'bg-primary/10 text-primary border border-primary/20';
    icon = <FileText className={iconSizes[size]} aria-hidden />;
  } else if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) || mimeType?.startsWith('image/')) {
    bg = 'bg-success/10 text-success border border-success/20';
    icon = <FileImage className={iconSizes[size]} aria-hidden />;
  } else if (['mp4', 'mov'].includes(ext) || mimeType?.startsWith('video/')) {
    bg = 'bg-accent/10 text-accent-foreground border border-accent/20';
    icon = <FileVideo className={iconSizes[size]} aria-hidden />;
  } else if (ext === 'txt') {
    bg = 'bg-surface-alt text-text-tertiary border border-border/60';
    icon = <FileText className={iconSizes[size]} aria-hidden />;
  } else {
    icon = <File className={iconSizes[size]} aria-hidden />;
  }

  return (
    <div className={cn('flex shrink-0 items-center justify-center rounded-lg', sizes[size], bg)}>
      {icon}
    </div>
  );
}
