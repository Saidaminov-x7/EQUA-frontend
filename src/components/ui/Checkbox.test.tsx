import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('assigns unique identifiers to repeated labels', () => {
    const html = renderToStaticMarkup(createElement(Fragment, null,
      createElement(Checkbox, { label: 'Enabled', defaultChecked: true }),
      createElement(Checkbox, { label: 'Enabled' }),
    ));
    const ids = [...html.matchAll(/<input[^>]*\sid="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(html).toContain('checked');
    expect(html.match(/lucide-check/g)).toHaveLength(2);
  });
});
