import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useMutation, useQuery } from '@tanstack/react-query';
import UserProfilePage from './UserProfilePage';

vi.mock('@tanstack/react-query', () => ({
  useMutation: vi.fn(() => ({ mutate: vi.fn(), isPending: false, variables: undefined })),
  useQuery: vi.fn(),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('react-router-dom', () => ({ Link: ({ children }: { children: ReactNode }) => createElement('a', { href: '/users' }, children), useNavigate: () => vi.fn(), useParams: () => ({ id: 'buyer-1' }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }) }));
vi.mock('../components/Layout', () => ({
  default: ({ children }: { children: ReactNode }) => createElement('main', null, children),
}));

describe('UserProfilePage shared admin layout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useQuery)
      .mockReturnValueOnce({ data: {
        id: 'buyer-1', name: 'Buyer', email: 'buyer@example.test', phone: '+998901234567',
        role: 'USER', isBlocked: false, createdAt: '2026-01-01T00:00:00Z', lastLoginAt: null,
      }, isLoading: false } as never)
      .mockReturnValue({ data: [], isLoading: false } as never);
    vi.mocked(useMutation).mockReturnValue({ mutate: vi.fn(), isPending: false, variables: undefined } as never);
  });

  it('uses the shared full-width frame and avoids local button and card style overrides', () => {
    const markup = renderToStaticMarkup(createElement(UserProfilePage));

    expect(markup).toContain('admin-page-full-width');
    expect(markup).toContain('Buyer');
    expect(markup).not.toContain('56rem');
    expect(markup).not.toContain('btn-primary');
    expect(markup).not.toContain('btn-ghost');
    expect(markup).not.toContain('btn-danger');
    expect(markup).not.toContain('rounded-xl');
    expect(markup).not.toContain('rounded-lg');
  });
});
