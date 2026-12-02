import { type ReactNode } from 'react';
import { ArrowLeft, ChevronLeft } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  backLink?: string;
  className?: string;
}

/**
 * PageHeader — editorial page header.
 * Consistent pattern: title, optional subtitle, optional action, optional back link.
 * Replaces oversized hero sections across all pages.
 */
export function PageHeader({
  title,
  subtitle,
  action,
  backLink,
  className,
}: PageHeaderProps) {
  const { t, dir } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const handleBack = () => {
    if (backLink) {
      navigate(backLink, { replace: true });
    } else {
      navigate(-1);
    }
  };

  const showBack = Boolean(backLink || location.pathname !== '/dashboard');

  return (
    <div
      className={cn(
        'flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-border/60 pb-4 mb-6',
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        {showBack && backLink && (
          <button
            onClick={handleBack}
            className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:text-primary transition-colors"
            aria-label={t('back')}
          >
            {dir === 'rtl' ? <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> : <ArrowLeft className="h-3.5 w-3.5" aria-hidden />}
            {t('back')}
          </button>
        )}
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {title.split(' · ')[0]}
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}