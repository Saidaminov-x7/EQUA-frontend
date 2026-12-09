import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { Table } from './Table';

it('renders a named native table and supports compact text', () => {
  const html = renderToStaticMarkup(createElement(Table, { 'aria-label': 'Orders', className: 'text-xs' }));
  expect(html).toContain('<table');
  expect(html).toContain('aria-label="Orders"');
  expect(html).toContain('text-xs');
  expect(html).not.toContain('text-sm');
});
