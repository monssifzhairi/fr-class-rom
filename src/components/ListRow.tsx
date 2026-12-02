import { type ReactNode } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

interface ListRowProps {
  avatar?: ReactNode;
  title: string;
  description?: string;
  status?: ReactNode;
  actions?: ReactNode;
  secondary?: ReactNode;
  className?: string;
  onClick?: () => void;
}

/**
 * ListRow — consistent list item pattern.
 * Used across mobile views, sidebars, and list sections.
 * Hairline borders, no cards, minimal decoration.
 */
export function ListRow({
  avatar,
  title,
  description,
  status,
  actions,
  secondary,
  className,
  onClick,
}: ListRowProps) {
  const { dir } = useLanguage();

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-3 py-2.5 rounded-lg border border-border/60 bg-secondary/40 transition-colors hover:bg-accent/50 cursor-pointer',
        onClick && 'cursor-pointer',
        className,
      )}
      onClick={onClick}
      role="button"
      tabIndex={0}
    >
      {avatar && (
        <div className="flex shrink-0 items-center justify-center">{avatar}</div>
      )}
      <div className="min-w-0 flex-1">
        {title && (
          <p className={cn('text-sm font-semibold text-foreground truncate', dir === 'rtl' ? 'text-end' : '')} dir="auto">
            {title}
          </p>
        )}
        {description && (
          <p className="text-[10px] text-muted-foreground truncate" dir="auto">
            {description}
          </p>
        )}
        {secondary && <span className="text-[10px] text-muted-foreground">{secondary}</span>}
      </div>
      {status && <div className="shrink-0">{status}</div>}
      {actions && <div className="shrink-0 flex items-center gap-1">{actions}</div>}
    </div>
  );
}