import type { HTMLAttributes, ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  icon?: ReactNode;
}

const alertStyles: Record<AlertVariant, { color: string; icon: ReactNode }> = {
  info: { color: 'border-primary-500/30 bg-primary-500/10 text-app', icon: <Info size={16} /> },
  success: { color: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', icon: <CircleCheck size={16} /> },
  warning: { color: 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200', icon: <TriangleAlert size={16} /> },
  error: { color: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300', icon: <CircleAlert size={16} /> },
};

/** Shared square-corner message surface with consistent live-region semantics. */
export function Alert({ variant = 'info', icon, className, children, ...props }: AlertProps) {
  const isError = variant === 'error';
  const styles = alertStyles[variant];

  return (
    <div
      {...props}
      role={props.role ?? (isError ? 'alert' : 'status')}
      aria-live={props['aria-live'] ?? (isError ? 'assertive' : 'polite')}
      className={twMerge(clsx('flex items-start gap-2 border p-3 text-sm rounded-[var(--radius-input)]', styles.color, className))}
    >
      <span className="mt-0.5 shrink-0" aria-hidden="true">{icon ?? styles.icon}</span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}
