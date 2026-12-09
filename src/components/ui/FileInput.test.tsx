import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FileInput } from './FileInput';

describe('FileInput', () => {
  it('keeps the native file-selection constraints and accessibility label', () => {
    const html = renderToStaticMarkup(createElement(FileInput, {
      accept: 'image/*', multiple: true, disabled: true, 'aria-label': 'Choose images',
    }));
    expect(html).toContain('type="file"');
    expect(html).toContain('accept="image/*"');
    expect(html).toContain('multiple');
    expect(html).toContain('disabled');
    expect(html).toContain('aria-label="Choose images"');
  });
});
