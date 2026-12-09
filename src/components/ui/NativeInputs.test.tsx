import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { RadioInput } from './RadioInput';
import { ColorInput } from './ColorInput';

it('preserves native radio and color input semantics', () => {
  const radio = renderToStaticMarkup(createElement(RadioInput, { name: 'report', value: 'orders', defaultChecked: true }));
  const color = renderToStaticMarkup(createElement(ColorInput, { 'aria-label': 'Color', defaultValue: '#ffffff' }));
  expect(radio).toContain('type="radio"');
  expect(radio).toContain('name="report"');
  expect(radio).toContain('checked');
  expect(color).toContain('type="color"');
  expect(color).toContain('aria-label="Color"');
});
