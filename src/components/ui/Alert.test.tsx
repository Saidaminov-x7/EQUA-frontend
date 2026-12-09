import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Alert } from './Alert';

describe('Alert', () => {
  it('renders errors as urgent accessible alerts with rounded styling', () => {
    const markup = renderToStaticMarkup(createElement(Alert, { variant: 'error' }, 'Something failed'));

    expect(markup).toContain('role="alert"');
    expect(markup).toContain('aria-live="assertive"');
    expect(markup).toContain('border-red-500/30');
    expect(markup).toContain('rounded-[var(--radius-input)]');
    expect(markup).toContain('Something failed');
  });

  it.each(['info', 'success', 'warning'] as const)('renders %s messages as polite status updates', (variant) => {
    const markup = renderToStaticMarkup(createElement(Alert, { variant }, 'Message'));

    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('Message');
  });
});
