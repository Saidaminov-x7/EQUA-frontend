import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Badge, type BadgeVariant } from './Badge';

describe('Badge', () => {
  it.each<BadgeVariant>(['success', 'warning', 'danger', 'info', 'primary', 'neutral'])(
    'renders the %s status with rounded corners and accessible text',
    (variant) => {
      const markup = renderToStaticMarkup(createElement(Badge, { variant, dot: true }, 'Status'));
      expect(markup).toContain('rounded-[var(--radius-input)]');
      expect(markup).toContain('aria-hidden="true"');
      expect(markup).toContain('Status');
    },
  );
});
