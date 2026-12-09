import type { ComponentPropsWithoutRef } from 'react';
import { twMerge } from 'tailwind-merge';

export function Table({ className, ...props }: ComponentPropsWithoutRef<'table'>) {
  return <table {...props} className={twMerge('w-full border-collapse text-left text-sm', className)} />;
}
