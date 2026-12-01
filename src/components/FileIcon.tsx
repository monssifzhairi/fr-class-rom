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
  let bg = 'bg-slate-100 text-slate-500 dark:bg-slate-500/10 dark:text-slate-300';
  if (ext === 'pdf') {
    Icon = FileText;
    bg = 'bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400';
  } else if (['ppt', 'pptx'].includes(ext)) {
    Icon = Presentation;
    bg = 'bg-orange-50 text-orange-500 dark:bg-orange-500/10 dark:text-orange-400';
  } else if (['doc', 'docx'].includes(ext)) {
    Icon = FileText;
    bg = 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400';
  } else if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) || mimeType?.startsWith('image/')) {
    Icon = FileImage;
    bg = 'bg-emerald-50 text-emerald-500 dark:bg-emerald-500/10 dark:text-emerald-400';
  } else if (['mp4', 'mov'].includes(ext) || mimeType?.startsWith('video/')) {
    Icon = FileVideo;
    bg = 'bg-violet-50 text-violet-500 dark:bg-violet-500/10 dark:text-violet-400';
  } else if (['xls', 'xlsx', 'csv'].includes(ext)) {
    Icon = FileSpreadsheet;
    bg = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10';
  } else if (['zip', 'rar'].includes(ext)) {
    Icon = FileArchive;
    bg = 'bg-amber-50 text-amber-500 dark:bg-amber-500/10 dark:text-amber-400';
  } else if (ext === 'txt') {
    Icon = FileText;
    bg = 'bg-slate-100 text-slate-600 dark:bg-slate-500/10 dark:text-slate-300';
  }

  return (
    <div className={cn('flex shrink-0 items-center justify-center rounded-2xl', sizes[size], bg, className)}>
      <Icon className={iconSizes[size]} aria-hidden />
    </div>
  );
}
