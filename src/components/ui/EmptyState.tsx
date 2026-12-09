import React from 'react';
import { twMerge } from 'tailwind-merge';
import { Inbox } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon,
  className,
}) => {
  return (
    <Card
      as="section"
      padding="none"
      className={twMerge(
        'flex flex-col items-center justify-center gap-[var(--space-filter-gap)] border-dashed p-[var(--space-empty-padding)] text-center',
        className,
      )}
    >
      {icon === undefined ? (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-input)] text-muted">
          <Inbox size={28} strokeWidth={1.5} />
        </div>
      ) : icon}
      <div className="min-w-0">
        <h3 className="text-base font-bold text-app">{title}</h3>
        {description && <p className="mt-1 text-xs leading-relaxed text-muted">{description}</p>}
        {actionLabel && onAction && (
          <Button variant="primary" size="sm" onClick={onAction} icon={actionIcon} className="mt-3">
            {actionLabel}
          </Button>
        )}
      </div>
    </Card>
  );
};
