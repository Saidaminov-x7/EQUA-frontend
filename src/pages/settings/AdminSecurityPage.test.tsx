import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import AdminSecurityPage from './AdminSecurityPage';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../../components/Layout', () => ({
  default: ({ children }: { children: ReactNode }) => createElement('main', null, children),
}));
vi.mock('../../components/security/AdminSecuritySection', () => ({
  AdminSecuritySection: () => createElement('section', { 'data-testid': 'totp-controls' }),
}));

describe('AdminSecurityPage', () => {
  it('explains account scope and separates Telegram login verification from TOTP', () => {
    const markup = renderToStaticMarkup(createElement(AdminSecurityPage));

    expect(markup).toContain('security.twoFactor');
    expect(markup).toContain('security.superAdminScopeNote');
    expect(markup).toContain('security.telegramVsTotpNote');
    expect(markup).toContain('data-testid="totp-controls"');
    expect(markup).toContain('admin-page-full-width');
  });
});
