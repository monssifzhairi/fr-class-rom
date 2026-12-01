import {
  FileText,
  FileImage,
  FileVideo,
  File,
  FileSpreadsheet,
  Presentation,
  FileArchive,
} from 'lucide-react';
import { cn } from '../lib/utils';

export function FileIcon({
  extension,
  mimeType,
  className,
  size = 'md',
}: {
  extension?: string | null;
  mimeType?: string | null;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const ext = (extension ?? '').toLowerCase();
  const sizes = { sm: 'h-8 w-8', md: 'h-11 w-11', lg: 'h-14 w-14' };
  const iconSizes = { sm: 'h-4 w-4', md: 'h-5 w-5', lg: 'h-7 w-7' };

  let Icon = File;
  let bg = 'bg-secondary text-muted-foreground';
  if (ext === 'pdf') {
    Icon = FileText;
    bg = 'bg-destructive/10 text-destructive border border-destructive/20';
  } else if (['ppt', 'pptx'].includes(ext)) {
    Icon = Presentation;
    bg = 'bg-warning/10 text-warning border border-warning/20';
  } else if (['doc', 'docx'].includes(ext)) {
    Icon = FileText;
    bg = 'bg-primary/10 text-primary border border-primary/20';
  } else if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) || mimeType?.startsWith('image/')) {
    Icon = FileImage;
    bg = 'bg-success/10 text-success border border-success/20';
  } else if (['mp4', 'mov'].includes(ext) || mimeType?.startsWith('video/')) {
    Icon = FileVideo;
    bg = 'bg-accent/10 text-accent-foreground border border-accent/20';
  } else if (['xls', 'xlsx', 'csv'].includes(ext)) {
    Icon = FileSpreadsheet;
    bg = 'bg-secondary text-muted-foreground';
  } else if (['zip', 'rar'].includes(ext)) {
    Icon = FileArchive;
    bg = 'bg-warning/10 text-warning border border-warning/20';
  } else if (ext === 'txt') {
    Icon = FileText;
    bg = 'bg-secondary text-muted-foreground';
  }

  return (
    <div className={cn('flex shrink-0 items-center justify-center rounded-2xl', sizes[size], bg, className)}>
      <Icon className={iconSizes[size]} aria-hidden />
    </div>
  );
}
