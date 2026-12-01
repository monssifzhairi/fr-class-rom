import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SectionProps {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Section — consistent section wrapper with header.
 * Used across all pages for visual consistency.
 * Hairline borders, compact typography, logical properties only.
 */
export function Section({
  title,
  subtitle,
  action,
  children,
  className,
}: SectionProps) {
  const hasHeader = title || subtitle || action;

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {hasHeader && (
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex flex-col gap-1">
            {title && (
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {title}
              </p>
            )}
            {title && subtitle && (
              <h2 className="font-display text-lg font-bold tracking-tight text-foreground">{subtitle}</h2>
            )}
            {!title && subtitle && (
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="flex-1">{children}</div>
    </div>
  );
}