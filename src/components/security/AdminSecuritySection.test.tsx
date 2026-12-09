import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminSecuritySection } from './AdminSecuritySection';

const { authState, getTotpStatus } = vi.hoisted(() => ({
  authState: { userId: 'admin-b' },
  getTotpStatus: vi.fn(),
}));

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({ user: { id: authState.userId } }),
}));
vi.mock('../../lib/authApi', () => ({
  getAdminTotpStatusApi: () => getTotpStatus(),
  setupAdminTotpApi: vi.fn(),
  enableAdminTotpApi: vi.fn(),
  regenerateAdminRecoveryCodesApi: vi.fn(),
  disableAdminTotpApi: vi.fn(),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../ui', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../ui')>();
  return {
    ...actual,
    Modal: ({ children }: { children: React.ReactNode }) => children,
  };
});

describe('AdminSecuritySection account isolation', () => {
  beforeEach(() => {
    authState.userId = 'admin-b';
    getTotpStatus.mockReset();
  });

  it('does not show another administrator’s cached TOTP status', () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: false } } });
    queryClient.setQueryData(['admin', 'security', 'totp'], { enabled: true, unusedRecoveryCodes: 8 });

    const markup = renderToStaticMarkup(createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(AdminSecuritySection),
    ));

    expect(markup).toContain('common.loading');
    expect(markup).not.toContain('security.enabled');
    expect(markup).not.toContain('security.disableAction');
  });
});
