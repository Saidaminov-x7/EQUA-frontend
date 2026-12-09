import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ErrorLogsPage from './ErrorLogsPage';

vi.mock('@tanstack/react-query', () => ({
  useMutation: vi.fn(),
  useQuery: vi.fn(),
  useQueryClient: vi.fn(),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: string | { defaultValue?: string; count?: number }) =>
      typeof options === 'string' ? options : options?.defaultValue ?? key,
    i18n: { language: 'ru' },
  }),
}));
vi.mock('../components/Layout', () => ({
  default: ({ children }: { children: ReactNode }) => createElement('main', null, children),
}));

describe('ErrorLogsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useQuery).mockReturnValue({
      data: { items: [], meta: { total: 0, totalPages: 1 } },
      isLoading: false,
    } as never);
    vi.mocked(useMutation).mockReturnValue({ mutate: vi.fn(), isPending: false } as never);
    vi.mocked(useQueryClient).mockReturnValue({ invalidateQueries: vi.fn() } as never);
  });

  it('uses the shared, accessible status filter with the unresolved option selected by default', () => {
    const markup = renderToStaticMarkup(createElement(ErrorLogsPage));

    expect(markup).toContain('aria-label="Фильтр по статусу решения"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('Нерешённые');
    expect(markup).toContain('Решённые');
    expect(markup).toContain('Все');
  });

  it('left-aligns labeled filters and keeps the total on the right in the same panel', () => {
    const markup = renderToStaticMarkup(createElement(ErrorLogsPage));
    const filterPanel = markup.slice(markup.indexOf('<section'), markup.indexOf('</section>') + '</section>'.length);

    expect(filterPanel).toContain('justify-between');
    expect(filterPanel).toContain('justify-start');
    expect(filterPanel).toContain('h-11 gap-0 p-0');
    expect(filterPanel).toContain('h-11 text-xs');
    expect(filterPanel).toContain('h-full px-2.5 py-1 text-xs');
    expect(filterPanel).toContain('Фильтр по статусу решения');
    expect(filterPanel).toContain('Всего: 0');
    expect(filterPanel).toContain('self-start shrink-0 text-right');
  });
});
