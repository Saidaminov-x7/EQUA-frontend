import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Tabs } from './Tabs';

describe('Tabs', () => {
  it('exposes the selected tab state and keeps the shared pill controls rounded', () => {
    const onChange = vi.fn();
    const markup = renderToStaticMarkup(createElement(Tabs, {
      tabs: [
        { id: '7', label: '7 days' },
        { id: '30', label: '30 days' },
      ],
      activeTab: '30',
      onChange,
      variant: 'pills',
      size: 'sm',
    }));

    expect(markup).toContain('aria-pressed="false"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('rounded-[var(--radius-input)]');
    expect(markup).toContain('hover:bg-[var(--color-primary)]');
    expect(markup).toContain('hover:text-[var(--color-on-primary)]');
    expect(onChange).not.toHaveBeenCalled();
  });
});
