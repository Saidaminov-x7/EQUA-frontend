import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Badge, type BadgeVariant } from './Badge';

describe('Badge', () => {
  it.each<BadgeVariant>(['success', 'warning', 'danger', 'info', 'primary', 'neutral'])(
    'renders the %s status with the shared square badge token and accessible text',
    (variant) => {
      const markup = renderToStaticMarkup(createElement(Badge, { variant, dot: true }, 'Status'));
      expect(markup).toContain('rounded-[var(--radius-badge)]');
      expect(markup).toContain('aria-hidden="true"');
      expect(markup).toContain('Status');
    },
  );
});
