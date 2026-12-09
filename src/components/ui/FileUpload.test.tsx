import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FileUpload } from './FileUpload';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key === 'media.chooseFiles' ? 'Выбрать файлы для загрузки' : key }),
}));

describe('FileUpload', () => {
  it('offers a named keyboard focus target for file selection', () => {
    const html = renderToStaticMarkup(createElement(FileUpload, { onUpload: vi.fn() }));
    expect(html).toContain('role="button"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('aria-label="Выбрать файлы для загрузки"');
  });

  it('uses rounded surfaces and localized file-size labels', () => {
    const html = renderToStaticMarkup(createElement(FileUpload, { onUpload: vi.fn() }));
    expect(html).toContain('rounded-[var(--radius-input)]');
    expect(html).not.toMatch(/rounded-(?:md|lg|xl|2xl|full)/);
    expect(html).toContain('media.fileSizeLimit');
  });

  it('disables file selection while uploading', () => {
    const html = renderToStaticMarkup(createElement(FileUpload, { onUpload: vi.fn(), loading: true }));
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toMatch(/<input[^>]*disabled/);
  });
});
