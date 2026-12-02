import { Children, isValidElement, useId, useState, type ReactElement, type ReactNode } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Inbox,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';

import {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
} from './ui/card';
import {
  Progress,
  ProgressIndicator,
} from './ui/progress';
import { Separator } from './ui/separator';
import {
  ScrollArea,
  ScrollBar,
  ScrollbarThumb,
} from './ui/scroll-area';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from './ui/dialog';
import {
  Select as ShadcnSelect,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectSeparator,
} from './ui/select';
import {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from './ui/sheet';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastAction,
  ToastClose,
} from './ui/toast';
import { Label } from './ui/label';
import { Checkbox } from './ui/checkbox';
import { Switch } from './ui/switch';
import {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
} from './ui/table';
import {
  Sidebar as ShadcnSidebar,
  SidebarHeader as ShadcnSidebarHeader,
  SidebarFooter as ShadcnSidebarFooter,
  SidebarTitle as ShadcnSidebarTitle,
  SidebarMenu as ShadcnSidebarMenu,
  SidebarGroup as ShadcnSidebarGroup,
  SidebarLabel as ShadcnSidebarLabel,
  SidebarItem as ShadcnSidebarItem,
  ITEMS as ShadcnITEMS,
} from './ui/sidebar';
import { Skeleton as ShadcnSkeleton } from './ui/skeleton';
import { Button as ShadcnButton } from './ui/button';
import type { ButtonProps as ShadcnButtonProps } from './ui/button';
import { Input as ShadcnInput } from './ui/input';
import { Badge as ShadcnBadge } from './ui/badge';
import { Textarea as ShadcnTextarea } from './ui/textarea';

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
  Progress,
  ProgressIndicator,
  Separator,
  ScrollArea,
  ScrollBar,
  ScrollbarThumb,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectSeparator,
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastAction,
  ToastClose,
  Label,
  Checkbox,
  Switch,
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableRow,
  TableHead,
  TableCell,
  TableCaption,
  ShadcnSidebar as Sidebar,
  ShadcnSidebarHeader as SidebarHeader,
  ShadcnSidebarFooter as SidebarFooter,
  ShadcnSidebarTitle as SidebarTitle,
  ShadcnSidebarMenu as SidebarMenu,
  ShadcnSidebarGroup as SidebarGroup,
  ShadcnSidebarLabel as SidebarLabel,
  ShadcnSidebarItem as SidebarItem,
  ShadcnITEMS as ITEMS,
  ShadcnSkeleton as Skeleton,
};

type ButtonVariant = ShadcnButtonProps['variant'] | 'danger';

interface ButtonProps extends Omit<ShadcnButtonProps, 'loading' | 'variant'> {
  variant?: ButtonVariant;
  loading?: boolean;
}

export function Button({
  variant = 'default',
  size = 'default',
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const shadcnVariant = variant === 'danger' ? 'destructive' : variant;
  return (
    <ShadcnButton
      variant={shadcnVariant}
      size={size}
      className={cn(
        loading && 'opacity-70 pointer-events-none',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden style={{ animationDuration: '0.8s' }} />}
      {children}
    </ShadcnButton>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, className, ...props }: InputProps) {
  const inputId = (props.id as string) ?? label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <Label htmlFor={inputId} className="text-sm font-semibold text-foreground">
          {label}
        </Label>
      )}
      <ShadcnInput
        id={inputId}
        className={cn(
          'h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-destructive focus-visible:ring-destructive',
          className,
        )}
        {...props}
      />
      {error && (
        <p className="flex items-center gap-1 text-xs text-destructive" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
        </p>
      )}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const badgeToneMap: Record<string, string> = {
  submitted: 'bg-success/10 text-success border border-success/20',
  reviewed: 'bg-primary/10 text-primary border border-primary/20',
  late: 'bg-destructive/10 text-destructive border border-destructive/20',
  missing: 'bg-destructive/10 text-destructive border border-destructive/20',
  pending: 'bg-muted text-muted-foreground border border-border',
  admin: 'bg-primary/10 text-primary border border-primary/20',
  teacher: 'bg-primary/10 text-primary border border-primary/20',
  student: 'bg-muted text-muted-foreground border border-border',
  active: 'bg-success/10 text-success border border-success/20',
  inactive: 'bg-muted text-muted-foreground border border-border',
  neutral: 'bg-muted text-muted-foreground border border-border',
};

export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <ShadcnBadge
      variant="default"
      className={cn(badgeToneMap[tone] ?? badgeToneMap.neutral, className)}
    >
      {children}
    </ShadcnBadge>
  );
}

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
        'flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold',
        sizes[size],
      )}
      aria-hidden
    >
      {initials || '?'}
    </div>
  );
}

export function Textarea({
  label,
  className,
  ...props
}: {
  label?: string;
  className?: string;
} & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const inputId = (props.id as string) ?? label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <Label htmlFor={inputId} className="text-sm font-semibold text-foreground">
          {label}
        </Label>
      )}
      <ShadcnTextarea
        id={inputId}
        className="flex min-h-[80px] w-full rounded-xl border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        {...props}
      />
    </div>
  );
}

const EMPTY_SELECT_VALUE = '__empty__';

export function Select({
  label,
  className,
  children,
  value,
  defaultValue,
  onChange,
  disabled,
  required,
  name,
  'aria-label': ariaLabel,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
  value?: string;
  defaultValue?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  'aria-label'?: string;
}) {
  const triggerId = useId();
  // The app writes options as native <option> elements. Radix Select only
  // understands its own <SelectItem>, so convert them here once instead of
  // leaving every dropdown in the app empty/unselectable.
  const options = Children.toArray(children).filter(
    (child): child is ReactElement<{ value?: string; children?: ReactNode }> => isValidElement(child),
  );
  const toRadixValue = (v: string) => (v === '' ? EMPTY_SELECT_VALUE : v);
  const fromRadixValue = (v: string) => (v === EMPTY_SELECT_VALUE ? '' : v);

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <Label htmlFor={triggerId} className="text-sm font-semibold text-foreground">
          {label}
        </Label>
      )}
      <ShadcnSelect
        value={value === undefined ? undefined : toRadixValue(value)}
        defaultValue={defaultValue === undefined ? undefined : toRadixValue(defaultValue)}
        onValueChange={(val) => {
          if (onChange) {
            onChange({ target: { value: fromRadixValue(val) } } as unknown as React.ChangeEvent<HTMLSelectElement>);
          }
        }}
        disabled={disabled}
        required={required}
        name={name}
      >
        <SelectTrigger
          id={triggerId}
          aria-label={ariaLabel}
          className="h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          <SelectValue placeholder="" />
        </SelectTrigger>
        <SelectContent className="p-2">
          {options.map((option, index) => {
            const optionValue = String(option.props.value ?? '');
            return (
              <SelectItem key={option.key ?? `${optionValue}-${index}`} value={toRadixValue(optionValue)}>
                {option.props.children}
              </SelectItem>
            );
          })}
        </SelectContent>
      </ShadcnSelect>
    </div>
  );
}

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
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className={maxWidth === 'max-w-3xl' ? 'max-w-3xl' : 'max-w-lg'}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export function Toasts({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div className="pointer-events-none fixed bottom-[100px] inset-x-1/2 z-[70] flex w-full max-w-xs -translate-x-1/2 flex-col gap-2 px-4 sm:bottom-6 sm:max-w-sm" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium shadow-md border',
            toast.type === 'success' && 'bg-success text-success-foreground border-success/30',
            toast.type === 'error' && 'bg-destructive text-destructive-foreground border-destructive/30',
            toast.type === 'info' && 'bg-primary text-primary-foreground border-primary/30',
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
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent-foreground">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden />}
      </div>
      <h3 className="font-display text-lg font-semibold text-foreground tracking-tight">{title}</h3>
      {text && <p className="max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action}
    </div>
  );
}

export function LoadingState({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-12" role="status" aria-label={label}>
      <div className="cinematic-spinner relative h-6 w-6" aria-hidden>
        <div className="absolute inset-0 rounded-full border-2 border-accent border-t-transparent" />
        <div className="absolute inset-0 rounded-full border-2 border-accent/50" />
        <div className="absolute inset-0 rounded-full border-2 border-accent/30" />
      </div>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry, retryLabel = 'Réessayer' }: { message: string; onRetry?: () => void; retryLabel?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertCircle className="h-7 w-7" aria-hidden />
      </div>
      <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden /> {retryLabel}
        </Button>
      )}
    </div>
  );
}

export function StatCard({
  icon,
  label,
  value,
  sub,
  accent = 'text-primary',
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
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
          {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', accent)}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-muted', className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary/80 transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground">{title}</h2>
        {action}
      </div>
      {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

export function Chevron({ direction = 'right' }: { direction?: 'left' | 'right' }) {
  return direction === 'left' ? <ChevronLeft className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />;
}

export function SkeletonLine({ className }: { className?: string }) {
  return <ShadcnSkeleton className={cn('h-3 w-full', className)} />;
}

export function SkeletonCircle({ className }: { className?: string }) {
  return <ShadcnSkeleton className={cn('h-8 w-8 rounded-full', className)} />;
}

export function SkeletonCard({ className }: { className?: string }) {
  return <ShadcnSkeleton className={cn('h-40 w-full rounded-xl border border-border', className)} />;
}

export function SkeletonTableRow({ className }: { className?: string }) {
  return <ShadcnSkeleton className={cn('h-12 w-full', className)} />;
}

// Signature components (Phase A)
export { DeadlineRail } from './DeadlineRail';
export { TallyStrip } from './TallyStrip';
export { FileSpine } from './FileSpine';
export { SubmissionReceipt } from './SubmissionReceipt';
export { StatusPill } from './StatusPill';

// Phase A — shared layout & data components
export { PageHeader } from './PageHeader';
export { DataTable } from './DataTable';
export { ListRow } from './ListRow';
export { Section } from './Section';
export { ConfirmDialog } from './ConfirmDialog';
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from './ui/tooltip';
