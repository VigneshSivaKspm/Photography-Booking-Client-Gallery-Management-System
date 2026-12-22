import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<string, string> = {
      primary: 'bg-primary text-white hover:bg-primary-hover shadow-sm',
      secondary: 'bg-surface-2 text-ink hover:bg-line/70',
      outline: 'border border-line bg-surface text-ink hover:bg-surface-2',
      ghost: 'text-ink-2 hover:bg-surface-2 hover:text-ink',
      danger: 'bg-danger text-white hover:opacity-90',
      success: 'bg-success text-white hover:opacity-90',
    };
    const sizes: Record<string, string> = {
      sm: 'h-8 px-3 text-xs rounded-[7px]',
      md: 'h-9 px-4 text-sm rounded-[8px]',
      lg: 'h-10 px-5 text-sm rounded-[8px]',
      icon: 'h-9 w-9 p-0 rounded-[8px]',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex cursor-pointer items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-50',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-[8px] border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-9 w-full rounded-[8px] border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60',
        className
      )}
      {...props}
    />
  )
);
Select.displayName = 'Select';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'min-h-[84px] w-full rounded-[8px] border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('mb-1 block text-xs font-medium text-ink-2', className)} {...props} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('card-surface', className)} {...props} />;
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = status.toLowerCase();
  let tone = 'bg-surface-2 text-ink-2 border-line';
  if (
    s.includes('completed') ||
    s.includes('approved') ||
    s.includes('paid') ||
    s.includes('confirmed') ||
    s.includes('available') ||
    s.includes('delivered') ||
    s.includes('ready') ||
    s.includes('present') ||
    s.includes('active') ||
    s.includes('closed')
  ) {
    tone = 'bg-success/12 text-success border-success/25';
  } else if (
    s.includes('overdue') ||
    s.includes('cancel') ||
    s.includes('lost') ||
    s.includes('rejected') ||
    s.includes('out of service') ||
    s.includes('absent') ||
    s.includes('urgent') ||
    s.includes('declined')
  ) {
    tone = 'bg-danger/12 text-danger border-danger/25';
  } else if (
    s.includes('pending') ||
    s.includes('revision') ||
    s.includes('partial') ||
    s.includes('maintenance') ||
    s.includes('negotiation') ||
    s.includes('review') ||
    s.includes('open') ||
    s.includes('high') ||
    s.includes('progress')
  ) {
    tone = 'bg-warning/15 text-warning border-warning/30';
  } else if (
    s.includes('scheduled') ||
    s.includes('issued') ||
    s.includes('reserved') ||
    s.includes('shared') ||
    s.includes('draft') ||
    s.includes('new') ||
    s.includes('shoot')
  ) {
    tone = 'bg-info/12 text-info border-info/25';
  }
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight',
        tone,
        className
      )}
    >
      {status}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  badge,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-1 text-sm text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card-surface flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-accent">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-ink-2">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-2xl',
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  footer?: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cn('relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[14px] border border-line bg-surface shadow-2xl', maxWidth)}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-ink-2">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface-2/50 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function KPICard({
  label,
  value,
  sublabel,
  icon: Icon,
  onClick,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  tone?: 'default' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
}) {
  const toneIcon: Record<string, string> = {
    default: 'bg-surface-2 text-ink',
    accent: 'bg-primary/12 text-primary dark:text-accent',
    success: 'bg-success/12 text-success',
    warning: 'bg-warning/15 text-warning',
    danger: 'bg-danger/12 text-danger',
    info: 'bg-info/12 text-info',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'card-surface group flex w-full flex-col items-start p-4 text-left transition-all',
        onClick && 'cursor-pointer hover:border-accent/50 hover:shadow-md'
      )}
    >
      <div className="flex w-full items-start justify-between gap-2">
        <span className="text-xs font-medium text-ink-2">{label}</span>
        <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', toneIcon[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2 font-heading text-2xl font-bold tracking-tight text-ink tabular-nums">{value}</div>
      {sublabel && <span className="mt-1 text-[11px] text-ink-muted">{sublabel}</span>}
    </button>
  );
}

export function ErrorBoundaryState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card-surface m-6 flex flex-col items-center justify-center p-10 text-center">
      <div className="mb-3 rounded-full bg-danger/12 px-3 py-1 text-xs font-semibold text-danger">Unexpected Error</div>
      <h2 className="text-lg font-semibold text-ink">Something went wrong rendering this workspace</h2>
      <p className="mt-2 max-w-lg text-sm text-ink-2">{message}</p>
      {onRetry && (
        <Button className="mt-4" onClick={onRetry}>
          Reload View
        </Button>
      )}
    </div>
  );
}
