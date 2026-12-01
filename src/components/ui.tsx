import { useState, type ReactNode } from 'react';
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

// ── shadcn/ui imports (local only, not re-exported) ──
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
  Sidebar,
  SidebarHeader,
  SidebarFooter,
  SidebarTitle,
  SidebarMenu,
  SidebarGroup,
  SidebarLabel,
  SidebarItem,
  ITEMS,
} from './ui/sidebar';

// ── Re-export shadcn components (no conflicts) ──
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
  Label as Label,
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
  Sidebar,
  SidebarHeader,
  SidebarFooter,
  SidebarTitle,
  SidebarMenu,
  SidebarGroup,
  SidebarLabel,
  SidebarItem,
  ITEMS,
};

// ── Button wrapper (adds loading prop) ──
import { Button as ShadcnButton, type ButtonProps as ShadcnButtonProps } from './ui/button';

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
        loading && 'opacity-80 pointer-events-none',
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

// ── Input wrapper (adds label, error, hint) ──
import { Input as ShadcnInput } from './ui/input';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, className, ...props }: InputProps) {
  const inputId = (props.id as string) ?? label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <Label htmlFor={inputId} className="text-sm font-semibold text-foreground dark:text-white">
          {label}
        </Label>
      )}
      <ShadcnInput
        id={inputId}
        className={cn(
          'h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-destructive focus-visible:ring-destructive',
        )}
        {...props}
      />
      {error && (
        <p className="flex items-center gap-1 text-xs text-destructive dark:text-destructive" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden /> {error}
        </p>
      )}
      {hint && !error && <p className="text-xs text-muted-foreground dark:text-muted-foreground">{hint}</p>}
    </div>
  );
}

// ── Badge wrapper (uses tone prop) ──
import { Badge as ShadcnBadge } from './ui/badge';

const badgeToneMap: Record<string, string> = {
  submitted: 'bg-success/10 text-success border border-success/20 dark:bg-success/20 dark:text-success dark:border-success/30',
  reviewed: 'bg-primary/10 text-primary-foreground border border-primary/20 dark:bg-primary/20 dark:text-primary dark:border-primary/30',
  late: 'bg-destructive/10 text-destructive border border-destructive/20 dark:bg-destructive/20 dark:text-destructive dark:border-destructive/30',
  missing: 'bg-destructive/10 text-destructive border border-destructive/20 dark:bg-destructive/20 dark:text-destructive dark:border-destructive/30',
  pending: 'bg-muted text-muted-foreground border border-border dark:bg-muted dark:text-muted-foreground dark:border-border',
  admin: 'bg-primary/10 text-primary-foreground border border-primary/20 dark:bg-primary/20 dark:text-primary dark:border-primary/30',
  teacher: 'bg-primary/10 text-primary-foreground border border-primary/20 dark:bg-primary/20 dark:text-primary dark:border-primary/30',
  student: 'bg-muted text-muted-foreground border border-border dark:bg-muted dark:text-muted-foreground dark:border-border',
  active: 'bg-success/10 text-success border border-success/20 dark:bg-success/20 dark:text-success dark:border-success/30',
  inactive: 'bg-muted text-muted-foreground border border-border dark:bg-muted dark:text-muted-foreground dark:border-border',
  neutral: 'bg-muted text-muted-foreground border border-border dark:bg-muted dark:text-muted-foreground dark:border-border',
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

// ── Avatar wrapper ──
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
        'flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent via-accent-foreground to-violet-foreground font-bold text-white',
        sizes[size],
      )}
      aria-hidden
    >
      {initials || '?'}
    </div>
  );
}

// ── Textarea wrapper (adds label) ──
import { Textarea as ShadcnTextarea } from './ui/textarea';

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
        <Label htmlFor={inputId} className="text-sm font-semibold text-foreground dark:text-white">
          {label}
        </Label>
      )}
      <ShadcnTextarea
        id={inputId}
        className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        {...props}
      />
    </div>
  );
}

// ── Select wrapper (adds label) ──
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
}) {
return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <Label className="text-sm font-semibold text-foreground dark:text-white">
          {label}
        </Label>
      )}
      <ShadcnSelect
        value={value}
        defaultValue={defaultValue}
        onValueChange={(val) => {
          if (onChange) {
            // Create a synthetic event for compatibility
            onChange({ target: { value: val } } as unknown as React.ChangeEvent<HTMLSelectElement>);
          }
        }}
        disabled={disabled}
        required={required}
        name={name}
      >
        <SelectTrigger className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
          <SelectValue placeholder="" />
        </SelectTrigger>
        <SelectContent className="p-2">
          {children}
        </SelectContent>
      </ShadcnSelect>
    </div>
  );
}

// ── Modal (alias for Dialog) ──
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

// ── Toast ──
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
            'pointer-events-auto flex items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-sm font-medium shadow-md border',
            toast.type === 'success' && 'bg-success text-white border-success/30',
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

// ── Empty state ──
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
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent-foreground dark:bg-accent/20 dark:text-accent">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden />}
      </div>
      <h3 className="font-display text-lg font-semibold text-foreground dark:text-white tracking-tight">{title}</h3>
      {text && <p className="max-w-sm text-sm text-muted-foreground dark:text-muted-foreground">{text}</p>}
      {action}
    </div>
  );
}

// ── Loading ──
export function LoadingState({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-12" role="status" aria-label={label}>
      <Loader2 className="h-6 w-6 animate-spin text-accent-foreground" aria-hidden style={{ animationDuration: '0.8s' }} />
      <p className="text-sm text-muted-foreground dark:text-muted-foreground">{label}</p>
    </div>
  );
}

// ── Error state ──
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive dark:bg-destructive/20">
        <AlertCircle className="h-7 w-7" aria-hidden />
      </div>
      <p className="max-w-sm text-sm text-muted-foreground dark:text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Réessayer
        </Button>
      )}
    </div>
  );
}

// ── Stat card ──
export function StatCard({
  icon,
  label,
  value,
  sub,
  accent = 'text-primary-foreground',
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
          <p className="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-foreground dark:text-white">
            {value}
          </p>
          {sub && <p className="mt-1 text-xs text-muted-foreground dark:text-muted-foreground">{sub}</p>}
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', accent)}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

// ── Progress bar ──
export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-muted', className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-gradient-to-r from-accent-500 to-violet-600 transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

// ── Section header ──
export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground dark:text-white">{title}</h2>
        {action}
      </div>
      {subtitle && <p className="text-sm text-muted-foreground dark:text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

// ── Chevron ──
export function Chevron({ direction = 'right' }: { direction?: 'left' | 'right' }) {
  return direction === 'left' ? <ChevronLeft className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />;
}
