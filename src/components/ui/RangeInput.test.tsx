import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { RangeInput } from './RangeInput';

it('renders the native range constraints and accessible name', () => {
  const html = renderToStaticMarkup(createElement(RangeInput, {
    min: 0, max: 100, step: 10, defaultValue: 20, 'aria-label': 'Zoom',
  }));
  expect(html).toContain('type="range"');
  expect(html).toContain('min="0"');
  expect(html).toContain('max="100"');
  expect(html).toContain('step="10"');
  expect(html).toContain('aria-label="Zoom"');
});
