import { useMemo } from 'react';
import { Clock3, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { formatDate, isOverdue, timeUntil } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface DeadlineItem {
  id: string;
  title: string;
  deadline: string | null;
  status: 'open' | 'closed' | 'submitted';
  onClick?: () => void;
}

interface DeadlineRailProps {
  items: DeadlineItem[];
  className?: string;
}

/**
 * Deadline Rail — horizontal strip of upcoming/past deadlines
 * with time-remaining pills and status badges.
 * Compact, no unnecessary borders, hairline separators only.
 */
export function DeadlineRail({ items, className }: DeadlineRailProps) {
  const { t } = useLanguage();

  const sorted = useMemo(() => {
    return [...items].sort((a, b) => {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    });
  }, [items]);

  if (sorted.length === 0) return null;

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {t('deadline')}
      </p>
      <div className="flex flex-col gap-1.5">
        {sorted.map((item) => {
          const overdue = item.deadline ? isOverdue(item.deadline) : false;
          const closed = item.status === 'closed' || overdue;
          const submitted = item.status === 'submitted';
          const remaining = item.deadline ? timeUntil(item.deadline) : '';

          let tone: 'open' | 'closed' | 'submitted' = item.status;
          if (submitted) tone = 'submitted';
          else if (closed) tone = 'closed';

          return (
            <div
              key={item.id}
              onClick={item.onClick}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg border border-border/60 transition-colors cursor-pointer hover:bg-accent/50',
                tone === 'submitted'
                  ? 'bg-success/5 border-success/20'
                  : tone === 'closed'
                    ? 'bg-destructive/5 border-destructive/20'
                    : 'bg-secondary/40 border-border',
              )}
              role="button"
              tabIndex={0}
              aria-label={`${item.title} — ${t(tone === 'submitted' ? 'submittedLower' : tone === 'closed' ? 'closed' : 'open')}`}
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-[9px] font-bold text-muted-foreground">
                {tone === 'submitted' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                ) : tone === 'closed' ? (
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                ) : (
                  <Clock3 className="h-3.5 w-3.5" aria-hidden />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground" dir="auto">
                  {item.title}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {item.deadline ? formatDate(item.deadline, true) : '—'}
                </p>
              </div>
              <div className="flex items-end gap-1">
                {submitted && (
                  <span className="rounded-full bg-success px-2 py-0.5 text-[10px] font-bold text-success-foreground">
                    {t('submittedLower')}
                  </span>
                )}
                {!submitted && remaining && (
                  <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', closed ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary')}>
                    {closed ? t('closed') : `${remaining} ${t('dueSoon')}`}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}