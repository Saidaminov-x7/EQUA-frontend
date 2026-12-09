import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders its message and an actionable button when a handler is provided', () => {
    const html = renderToStaticMarkup(createElement(EmptyState, {
      title: 'No results', description: 'Try again', actionLabel: 'Retry', onAction: vi.fn(),
    }));
    expect(html).toContain('No results');
    expect(html).toContain('Try again');
    expect(html).toContain('<section');
    expect(html).toContain('flex-col');
    expect(html).toContain('items-center');
    expect(html).toContain('justify-center');
    expect(html).toContain('text-center');
    expect(html).toContain('p-[var(--space-empty-padding)]');
    expect(html).not.toContain('bg-[var(--color-surface-soft)]');
    expect(html).toContain('<button');
    expect(html).toContain('Retry');
  });

  it('does not render a button without an action handler', () => {
    const html = renderToStaticMarkup(createElement(EmptyState, { title: 'Empty', actionLabel: 'Retry' }));
    expect(html).not.toContain('<button');
  });
});
