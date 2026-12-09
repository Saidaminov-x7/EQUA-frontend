import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuery } from '@tanstack/react-query';
import UserProfilePage from './UserProfilePage';

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('react-router-dom', () => ({
  Link: ({ children }: { children: ReactNode }) => createElement('a', { href: '/users' }, children),
  useNavigate: () => vi.fn(),
  useParams: () => ({ id: 'test-user' }),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}));
vi.mock('../components/Layout', () => ({
  default: ({ children, title }: { children: ReactNode; title: string }) =>
    createElement('main', { 'data-title': title }, children),
}));

describe('UserProfilePage account details', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useQuery).mockReturnValue({
      data: {
        id: 'test-user',
        name: 'Test Buyer',
        email: 'buyer@example.invalid',
        phone: '',
        role: 'USER',
        isBlocked: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        lastLoginAt: null,
      },
      isLoading: false,
    } as never);
  });

  it('renders account details and retained security actions without deleted AI sessions', () => {
    const markup = renderToStaticMarkup(createElement(UserProfilePage));

    expect(markup).toContain('Test Buyer');
    expect(markup).toContain('Recent activity');
    expect(markup).toContain('Sessions');
    expect(markup).toContain('Block');
    expect(markup).not.toContain('AI sessions');
  });

  it('uses singular copy when the requested user does not exist', () => {
    vi.mocked(useQuery).mockReturnValue({ data: undefined, isLoading: false } as never);

    const markup = renderToStaticMarkup(createElement(UserProfilePage));

    expect(markup).toContain('users.userMissing');
    expect(markup).not.toContain('users.userNotFound');
  });
});
