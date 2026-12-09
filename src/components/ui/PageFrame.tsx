import type { HTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';

export function PageFrame({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={twMerge(className, 'admin-page-full-width space-y-[var(--space-page-section)]')} />;
}
