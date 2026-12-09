import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import WebhooksPage from './WebhooksPage';

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(() => ({ mutate: vi.fn(), isPending: false, variables: undefined })),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (_key: string, fallback?: string) => fallback ?? _key, i18n: { language: 'en' } }) }));
vi.mock('../../components/Layout', () => ({ default: ({ children }: { children: ReactNode }) => createElement('main', null, children) }));
vi.mock('../../components/ui', () => ({
  Button: ({ children, ...props }: { children: ReactNode }) => createElement('button', props, children),
  EmptyState: ({ title }: { title: string }) => createElement('section', null, title),
  Modal: ({ children, footer }: { children: ReactNode; footer: ReactNode }) => createElement('section', null, children, footer),
  Select: () => createElement('div'),
}));

describe('WebhooksPage', () => {
  beforeEach(async () => {
    const { useQuery } = await import('@tanstack/react-query');
    vi.mocked(useQuery).mockReturnValue({ data: [], isLoading: false } as never);
  });

  it('associates webhook form labels with their shared input controls', () => {
    const markup = renderToStaticMarkup(createElement(WebhooksPage));
    const inputIds = [...markup.matchAll(/<input[^>]*\bid="([^"]+)"/g)].map((match) => match[1]);
    const labelTargets = [...markup.matchAll(/<label[^>]*\bfor="([^"]+)"/g)].map((match) => match[1]);

    expect(inputIds).toHaveLength(2);
    expect(labelTargets).toEqual(inputIds);
  });
});
