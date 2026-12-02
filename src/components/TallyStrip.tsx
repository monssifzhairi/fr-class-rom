import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TallyItem {
  label: string;
  value: string | number;
  sub?: string;
  icon?: ReactNode;
  tone?: 'default' | 'primary' | 'success' | 'destructive' | 'warning';
}

interface TallyStripProps {
  items: TallyItem[];
  className?: string;
}

/**
 * Tally Strip — compact horizontal stat strip.
 * Hairline rules between items, no cards, no shadows.
 * tabular-nums for numeric values.
 */
export function TallyStrip({ items, className }: TallyStripProps) {

  const toneStyles: Record<string, string> = {
    default: 'text-foreground border-border',
    primary: 'text-primary border-primary/30',
    success: 'text-success border-success/30',
    destructive: 'text-destructive border-destructive/30',
    warning: 'text-warning border-warning/30',
  };

  if (items.length === 0) return null;

  return (
    <div className={cn('grid grid-cols-2 gap-2 border-y border-border/60 py-3 md:flex md:items-center md:gap-4', className)}>
      {items.map((item, i) => (
        <div
          key={i}
          className={cn(
            'flex min-w-0 items-center gap-2 rounded-lg bg-secondary/30 p-2 md:rounded-none md:bg-transparent md:p-0 md:border-start md:border-border/60 md:ps-4 md:first:border-0 md:first:ps-0',
            i === 0 && 'md:ps-0',
          )}
        >
          {item.icon && (
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent/50 text-accent-foreground">
              {item.icon}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {item.label}
            </p>
            <p className={cn('font-display text-sm font-extrabold leading-tight tracking-tight text-foreground tabular-nums break-words', toneStyles[item.tone ?? 'default'])}>
              {item.value}
            </p>
            {item.sub && (
              <p className="text-[10px] text-muted-foreground">{item.sub}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}