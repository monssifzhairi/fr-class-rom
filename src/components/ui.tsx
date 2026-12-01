import { useEffect, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from 'react';
import {
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Inbox,
  ChevronRight,
  ChevronLeft,
  RefreshCw,
} from 'lucide-react';
import { cn } from '../lib/utils';

/* ============================================================================
   DESIGN TOKENS (applied via Tailwind classes)
   ============================================================================ */

/* ── Button ── */
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variants: Record<string, string> = {
    primary:
      'bg-accent-600 text-white shadow-sm shadow-accent-600/20 hover:bg-accent-700 active:bg-accent-800 disabled:bg-accent-200 disabled:text-white/60 disabled:shadow-none',
    secondary:
      'bg-base-3 text-ink-2 hover:bg-base-hover dark:bg-inverse-3 dark:text-ink-2 dark:hover:bg-inverse-hover disabled:opacity-50 disabled:shadow-none',
    ghost:
      'text-ink-2 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3 disabled:opacity-50 disabled:shadow-none',
    danger:
      'bg-danger text-white hover:bg-danger/90 active:bg-danger/80 disabled:opacity-50 disabled:shadow-none',
    outline:
      'border border-base-line bg-base text-ink hover:bg-base-2 dark:border-inverse-line dark:bg-inverse-2 dark:text-ink-inverse dark:hover:bg-inverse-3 disabled:opacity-50 disabled:shadow-none',
  };
  const sizes: Record<string, string> = {
    sm: 'h-9 px-3.5 text-sm gap-1.5',
    md: 'h-11 px-5 text-sm font-semibold gap-2',
    lg: 'h-13 px-7 text-base font-semibold gap-2',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-semibold rounded-xl transition-colors duration-150 active:scale-95 disabled:cursor-not-allowed disabled:active:scale-100',
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden style={{ animationDuration: '0.8s' }} />
      )}
      {children}
    </button>
  );
}

/* ── Card ── */
export function Card({ className, style, children }: { className?: string; style?: React.CSSProperties; children: ReactNode }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-base-line bg-base shadow-xs dark:border-inverse-line dark:bg-inverse-2',
        className,
      )}
      style={style}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('px-5 pt-5 pb-3', className)}>{children}</div>;
}

export function CardTitle({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <h3 className={cn('font-display text-base font-semibold text-ink dark:text-ink-inverse tracking-tight', className)}>
      {children}
    </h3>
  );
}

/* ── Badge ── */
const badgeColors: Record<string, string> = {
  submitted: 'bg-success-light text-success dark:bg-success/10 dark:text-success/400 border border-success/20 dark:border-success/30',
  reviewed: 'bg-accent-50 text-accent-700 dark:bg-accent-900/10 dark:text-accent-300 dark:border-accent-700/30 border border-accent-200 dark:border-accent-800/30',
  late: 'bg-danger-light text-danger dark:bg-danger/10 dark:text-danger/400 border border-danger/20 dark:border-danger/30',
  missing: 'bg-danger-light text-danger dark:bg-danger/10 dark:text-danger/400 border border-danger/20 dark:border-danger/30',
  pending: 'bg-base-3 text-ink-2 dark:bg-inverse-3 dark:text-ink-inverse-2 border border-base-line dark:border-inverse-line',
  admin: 'bg-accent-50 text-accent-700 dark:bg-accent-900/10 dark:text-accent-300 dark:border-accent-700/30 border border-accent-200 dark:border-accent-800/30',
  teacher: 'bg-accent-50 text-accent-700 dark:bg-accent-900/10 dark:text-accent-300 dark:border-accent-700/30 border border-accent-200 dark:border-accent-800/30',
  student: 'bg-base-3 text-ink-2 dark:bg-inverse-3 dark:text-ink-inverse-2 border border-base-line dark:border-inverse-line',
  active: 'bg-success-light text-success dark:bg-success/10 dark:text-success/400 border border-success/20 dark:border-success/30',
  inactive: 'bg-base-3 text-ink-3 dark:bg-inverse-3 dark:text-ink-inverse-2 border border-base-line dark:border-inverse-line',
  neutral: 'bg-base-3 text-ink-3 dark:bg-inverse-3 dark:text-ink-inverse-2 border border-base-line dark:border-inverse-line',
};

export function Badge({ tone = 'neutral', className, children }: { tone?: string; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset',
        badgeColors[tone] ?? badgeColors.neutral,
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ── Input ── */
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, className, id, ...props }: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-semibold text-ink-2 dark:text-ink-inverse-2">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'h-11 w-full rounded-lg border bg-base px-3.5 text-sm text-ink placeholder:text-ink-3 transition-colors',
          'border-base-line focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500',
          'dark:border-inverse-line dark:bg-inverse-3 dark:text-ink-inverse dark:placeholder:text-ink-3',
          error && 'border-danger focus:border-danger focus:ring-danger/20',
        )}
        {...props}
      />
      {error && (
        <p className="flex items-center gap-1 text-xs text-danger dark:text-danger/90" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
        </p>
      )}
      {hint && !error && <p className="text-xs text-ink-3 dark:text-ink-inverse-2">{hint}</p>}
    </div>
  );
}

export function Textarea({
  label,
  className,
  id,
  ...props
}: { label?: string; className?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-semibold text-ink-2 dark:text-ink-inverse-2">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className="w-full rounded-lg border border-base-line bg-base px-3.5 py-3 text-sm text-ink placeholder:text-ink-3 transition-colors focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500 dark:border-inverse-line dark:bg-inverse-3 dark:text-ink-inverse dark:placeholder:text-ink-inverse-2"
        {...props}
      />
    </div>
  );
}

export function Select({
  label,
  className,
  id,
  children,
  ...props
}: { label?: string; className?: string; children: ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-semibold text-ink-2 dark:text-ink-inverse-2">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className="h-11 w-full rounded-lg border border-base-line bg-base px-3.5 text-sm text-ink transition-colors focus:border-accent-500 focus:outline-none focus:ring-1 focus:ring-accent-500 dark:border-inverse-line dark:bg-inverse-3 dark:text-ink-inverse"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

/* ── Modal ── */
export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        className="absolute inset-0 bg-ink/40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-label="Fermer"
      />
      <div
        className={cn(
          'relative w-full max-h-[90dvh] overflow-y-auto rounded-2xl bg-base shadow-xl animate-slide-up dark:bg-inverse-2 sm:rounded-2xl sm:max-w-md',
          maxWidth,
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-base-line bg-base/95 px-5 py-3.5 backdrop-blur-sm dark:border-inverse-line dark:bg-inverse-2/95">
          <h2 className="font-display text-sm font-semibold text-ink dark:text-ink-inverse tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ── Toast ── */
export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export function Toasts({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div className="pointer-events-none fixed bottom-[100px] left-1/2 z-[70] flex w-full max-w-xs -translate-x-1/2 flex-col gap-2 px-4 sm:bottom-6 sm:max-w-sm" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium shadow-md animate-slide-up border',
            toast.type === 'success' && 'bg-success text-white border-success/30',
            toast.type === 'error' && 'bg-danger text-white border-danger/30',
            toast.type === 'info' && 'bg-accent-600 text-white border-accent-500/30',
          )}
        >
          {toast.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />}
          {toast.type === 'error' && <AlertCircle className="h-4 w-4 shrink-0" aria-hidden />}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}

let toastId = 0;
export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const push = (message: string, type: ToastItem['type'] = 'success') => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  };
  return { toasts, push };
}

/* ── Empty state ── */
export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon?: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 px-8 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-50 text-accent-600 dark:bg-accent-900/20 dark:text-accent-400">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden />}
      </div>
      <h3 className="font-display text-lg font-semibold text-ink dark:text-ink-inverse tracking-tight">{title}</h3>
      {text && <p className="max-w-sm text-sm text-ink-3 dark:text-ink-inverse-2">{text}</p>}
      {action}
    </div>
  );
}

/* ── Skeleton ── */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-lg bg-base-2 dark:bg-inverse-3',
        className,
      )}
      aria-hidden
    />
  );
}

/* ── Loading ── */
export function LoadingState({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-12" role="status" aria-label={label}>
      <Loader2 className="h-6 w-6 animate-spin text-accent-600" aria-hidden style={{ animationDuration: '0.8s' }} />
      <p className="text-sm text-ink-3 dark:text-ink-inverse-2">{label}</p>
    </div>
  );
}

/* ── Error state ── */
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-danger/10 text-danger dark:bg-danger/20">
        <AlertCircle className="h-7 w-7" aria-hidden />
      </div>
      <p className="max-w-sm text-sm text-ink-3 dark:text-ink-inverse-2">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Réessayer
        </Button>
      )}
    </div>
  );
}

/* ── Stat card ── */
export function StatCard({
  icon,
  label,
  value,
  sub,
  accent = 'text-accent-600',
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub?: string;
  accent?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-ink-3 dark:text-ink-inverse-2 uppercase tracking-wider">{label}</p>
          <p className="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-ink dark:text-ink-inverse">
            {value}
          </p>
          {sub && <p className="mt-1 text-xs text-ink-3 dark:text-ink-inverse-2">{sub}</p>}
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white', accent.replace('text-', 'bg-') + '/90')}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

/* ── Avatar ── */
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  const sizes = { sm: 'h-7 w-7 text-[10px]', md: 'h-9 w-9 text-xs', lg: 'h-12 w-12 text-sm' };
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent-500 via-accent-600 to-violet-600 font-bold text-white',
        sizes[size],
      )}
      aria-hidden
    >
      {initials || '?'}
    </div>
  );
}

/* ── Progress bar ── */
export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-base-2 dark:bg-inverse-3', className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-gradient-to-r from-accent-500 to-violet-600 transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

/* ── Section header ── */
export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-ink dark:text-ink-inverse">{title}</h2>
        {action}
      </div>
      {subtitle && <p className="text-sm text-ink-3 dark:text-ink-inverse-2">{subtitle}</p>}
    </div>
  );
}

/* ── Chevron ── */
export function Chevron({ direction = 'right' }: { direction?: 'left' | 'right' }) {
  return direction === 'left' ? <ChevronLeft className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />;
}

/* ── Link button (for nav) ── */
export function NavLinkItem({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <div className={cn(
      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      active ? 'bg-accent-600 text-white shadow-sm shadow-accent-600/20' : 'text-ink-2 hover:bg-base-2 dark:text-ink-inverse-2 dark:hover:bg-inverse-3',
    )}>
      {children}
    </div>
  );
}
