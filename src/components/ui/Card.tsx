import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import uiStyles from './themeStyles.module.css';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  as?: 'div' | 'section' | 'article';
  variant?: 'default' | 'flat' | 'bordered' | 'elevated';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  title?: React.ReactNode;
  description?: React.ReactNode;
  headerAction?: React.ReactNode;
}

export const Card = React.forwardRef<HTMLElement, CardProps>(({
  as: Tag = 'div',
  variant = 'default',
  padding = 'md',
  title,
  description,
  headerAction,
  className,
  children,
  ...props
}, ref) => {
  const paddingStyles = {
    none: 'p-0',
    sm: 'p-[var(--space-card-padding-compact)]',
    md: 'p-[var(--space-card-padding)]',
    lg: 'p-[var(--space-card-padding-large)]',
  }[padding];

  const variantStyles = {
    default: 'bg-surface border border-app',
    flat: 'bg-surface border-0',
    bordered: 'bg-surface border border-app',
    elevated: 'bg-surface border border-app shadow-sm',
  }[variant];

  const elementProps = {
    ...props,
    ref,
    className: twMerge(
        clsx('admin-dot-grid-surface rounded-[var(--radius-card)] transition-colors', uiStyles.fontTheme, variantStyles, paddingStyles),
        className,
      ),
  };
  return React.createElement(
    Tag,
    elementProps,
    <>
      {(title || description || headerAction) && (
        <div className="mb-4 flex flex-col items-stretch gap-2 border-b border-app pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            {title && typeof title === 'string' ? (
              <h3 className="text-base font-bold text-app tracking-tight">{title}</h3>
            ) : (
              title
            )}
            {description && (
              <p className="text-xs text-muted mt-0.5">{description}</p>
            )}
          </div>
          {headerAction && <div className="shrink-0 self-end sm:self-auto">{headerAction}</div>}
        </div>
      )}
      {children}
    </>,
  );
});
Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div
    className={twMerge(
      'flex items-center justify-between gap-4 mb-4 pb-3 border-b border-app',
      className,
    )}
    {...props}
  >
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className,
  children,
  ...props
}) => (
  <h3
    className={twMerge('text-base font-bold text-app tracking-tight', className)}
    {...props}
  >
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  className,
  children,
  ...props
}) => (
  <p className={twMerge('text-xs text-muted mt-0.5', className)} {...props}>
    {children}
  </p>
);

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div className={twMerge('space-y-4', className)} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => (
  <div
    className={twMerge(
      'flex items-center justify-between gap-4 mt-6 pt-4 border-t border-app',
      className,
    )}
    {...props}
  >
    {children}
  </div>
);
