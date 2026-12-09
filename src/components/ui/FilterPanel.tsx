import type { HTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';
import { Card } from './Card';

/** Shared surface and field spacing for search/filter groups. */
export function FilterPanel({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <Card
      as="section"
      padding="none"
      className={twMerge('admin-filter-panel p-[var(--space-filter-padding)]', className)}
      {...props}
    />
  );
}
