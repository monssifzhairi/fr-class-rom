import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';

interface StatusPillProps {
  status: 'submitted' | 'reviewed' | 'late' | 'missing' | 'pending' | 'open' | 'closed' | 'active' | 'inactive';
  className?: string;
  labelOverride?: string;
}

/**
 * Unified StatusPill — single status badge used across all pages.
 * Replaces scattered Badge tone maps. Hairline border, no shadow.
 */
export function StatusPill({ status, className, labelOverride }: StatusPillProps) {
  const { t } = useLanguage();
  const toneMap: Record<string, { bg: string; border: string; text: string }> = {
    submitted: { bg: 'bg-primary/10', border: 'border-primary/20', text: 'text-primary' },
    reviewed: { bg: 'bg-success/10', border: 'border-success/20', text: 'text-success' },
    late: { bg: 'bg-destructive/10', border: 'border-destructive/20', text: 'text-destructive' },
    missing: { bg: 'bg-destructive/10', border: 'border-destructive/20', text: 'text-destructive' },
    pending: { bg: 'bg-muted', border: 'border-border', text: 'text-muted-foreground' },
    open: { bg: 'bg-success/10', border: 'border-success/20', text: 'text-success' },
    closed: { bg: 'bg-destructive/10', border: 'border-destructive/20', text: 'text-destructive' },
    active: { bg: 'bg-success/10', border: 'border-success/20', text: 'text-success' },
    inactive: { bg: 'bg-muted', border: 'border-border', text: 'text-muted-foreground' },
  };

  const tone = toneMap[status] ?? toneMap.pending;

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition-colors',
        tone.bg,
        tone.border,
        tone.text,
        className,
      )}
    >
      {labelOverride ?? t(status)}
    </span>
  );
}