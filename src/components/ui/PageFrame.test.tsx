import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { PageFrame } from './PageFrame';

it('preserves page attributes and enforces the shared section spacing token', () => {
  const html = renderToStaticMarkup(createElement(PageFrame, { id: 'orders', className: 'space-y-4' }, 'Orders'));
  expect(html).toContain('id="orders"');
  expect(html).toContain('admin-page-full-width space-y-[var(--space-page-section)]');
  expect(html).toContain('Orders');
});
