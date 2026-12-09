import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminTotpAccessGate } from './AdminTotpAccessGate';

const { authState, queryState, useQueryMock } = vi.hoisted(() => ({
  authState: { userId: 'admin-b', adminRole: 'ADMIN' },
  queryState: { current: { data: undefined as { enabled: boolean } | undefined, isLoading: false, isError: false, isFetching: false, refetch: vi.fn() } },
  useQueryMock: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({ useQuery: useQueryMock }));
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { id: authState.userId, adminRole: authState.adminRole } }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../../lib/authApi', () => ({ getAdminTotpStatusApi: vi.fn() }));
vi.mock('./AdminTotpRequiredPage', () => ({ AdminTotpRequiredPage: () => createElement('main', null, 'TOTP_SETUP_REQUIRED') }));
vi.mock('../Layout', () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock('../ui/FullScreenLoader', () => ({ default: () => createElement('div', null, 'LOADING') }));
vi.mock('../ui', () => ({
  Button: ({ children }: { children: React.ReactNode }) => children,
  Card: ({ children }: { children: React.ReactNode }) => children,
  PageFrame: ({ children }: { children: React.ReactNode }) => children,
}));

describe('AdminTotpAccessGate', () => {
  beforeEach(() => {
    useQueryMock.mockClear();
    authState.userId = 'admin-b';
    authState.adminRole = 'ADMIN';
    queryState.current = { data: undefined, isLoading: false, isError: false, isFetching: false, refetch: vi.fn() };
    useQueryMock.mockImplementation(() => queryState.current);
  });

  it('shows the required setup page when the backend says TOTP is disabled', () => {
    queryState.current.data = { enabled: false };
    const markup = renderToStaticMarkup(createElement(AdminTotpAccessGate, null, createElement('main', null, 'ADMIN_PAGE')));

    expect(markup).toContain('TOTP_SETUP_REQUIRED');
    expect(markup).not.toContain('ADMIN_PAGE');
    expect(useQueryMock.mock.calls[0][0].queryKey).toEqual(['admin', 'admin-b', 'security', 'totp']);
  });

  it('does not require personal TOTP setup for super admins protected by server-enforced Telegram MFA', () => {
    authState.adminRole = 'SUPER_ADMIN';
    queryState.current.data = { enabled: false };

    const markup = renderToStaticMarkup(createElement(AdminTotpAccessGate, null, createElement('main', null, 'ADMIN_PAGE')));

    expect(markup).toContain('ADMIN_PAGE');
    expect(markup).not.toContain('TOTP_SETUP_REQUIRED');
    expect(useQueryMock.mock.calls[0][0].enabled).toBe(false);
  });

  it('renders the requested page after TOTP is enabled', () => {
    queryState.current.data = { enabled: true };
    const markup = renderToStaticMarkup(createElement(AdminTotpAccessGate, null, createElement('main', null, 'ADMIN_PAGE')));

    expect(markup).toContain('ADMIN_PAGE');
  });

  it('fails closed with a retry message if TOTP status cannot be read', () => {
    queryState.current.isError = true;
    const markup = renderToStaticMarkup(createElement(AdminTotpAccessGate, null, createElement('main', null, 'ADMIN_PAGE')));

    expect(markup).toContain('security.statusUnavailableDescription');
    expect(markup).not.toContain('ADMIN_PAGE');
  });
});
