import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FilterPanel } from './FilterPanel';

describe('FilterPanel', () => {
  it('uses the shared card surface and field-gap token', () => {
    const markup = renderToStaticMarkup(createElement(FilterPanel, { 'aria-label': 'Filters' }, 'Controls'));
    expect(markup).toContain('<section');
    expect(markup).toContain('admin-filter-panel');
    expect(markup).toContain('p-[var(--space-filter-padding)]');
    expect(markup).toContain('Controls');
  });
});
