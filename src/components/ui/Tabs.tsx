import React from 'react';
import { Button } from './Button';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface TabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
  tabs: TabItem<T>[];
  activeTab: T;
  onChange: (tabId: T) => void;
  variant?: 'pills' | 'underline' | 'segmented';
  size?: 'sm' | 'md';
  className?: string;
}

export function Tabs<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  variant = 'segmented',
  size = 'md',
  className,
}: TabsProps<T>) {
  const isSm = size === 'sm';

  if (variant === 'underline') {
    return (
      <div className={twMerge('flex border-b border-app space-x-4', className)}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <Button variant="ghost"
              key={tab.id}
              type="button"
              aria-pressed={isActive}
              disabled={tab.disabled}
              onClick={() => !tab.disabled && onChange(tab.id)}
              className={clsx(
                'flex items-center gap-2 pb-2.5 px-1 font-medium transition-all border-b-2 cursor-pointer outline-none',
                isSm ? 'text-xs' : 'text-sm',
                isActive
                  ? 'border-[var(--color-primary)] text-app font-semibold'
                  : 'border-transparent text-muted hover:text-app hover:border-gray-300 dark:hover:border-gray-700',
                tab.disabled && 'opacity-50 cursor-not-allowed',
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge}
            </Button>
          );
        })}
      </div>
    );
  }

  if (variant === 'pills') {
    return (
      <div className={twMerge('flex flex-wrap gap-1.5', className)}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <Button variant="ghost"
              key={tab.id}
              type="button"
              aria-pressed={isActive}
              disabled={tab.disabled}
              onClick={() => !tab.disabled && onChange(tab.id)}
              className={clsx(
                'flex items-center gap-1.5 font-medium rounded-[var(--radius-input)] transition-all cursor-pointer outline-none',
                isSm ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm',
                isActive
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-on-primary)] shadow-xs font-semibold'
                  : 'bg-surface text-muted hover:text-app hover:bg-[var(--color-surface-soft)] border border-app',
                tab.disabled && 'opacity-50 cursor-not-allowed',
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge}
            </Button>
          );
        })}
      </div>
    );
  }

  // Segmented control variant (default)
  return (
    <div
      className={twMerge(
        'inline-flex items-center gap-1 rounded-[var(--radius-input)] border border-app bg-surface p-1',
        isSm && 'h-11 gap-0 p-0',
        className,
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <Button variant="ghost"
            key={tab.id}
            type="button"
            aria-pressed={isActive}
            disabled={tab.disabled}
            onClick={() => !tab.disabled && onChange(tab.id)}
            className={clsx(
              'flex items-center justify-center gap-1.5 rounded-[var(--radius-input)] transition-all cursor-pointer outline-none select-none font-medium',
              isSm ? 'h-full px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-xs sm:text-sm',
              isActive
                ? 'border border-[var(--color-action-bg)] bg-[var(--color-action-bg)] font-bold text-[var(--color-on-action)] shadow-xs'
                : 'text-muted hover:bg-[var(--color-surface-soft)] hover:text-app',
              tab.disabled && 'opacity-50 cursor-not-allowed',
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge}
          </Button>
        );
      })}
    </div>
  );
}
