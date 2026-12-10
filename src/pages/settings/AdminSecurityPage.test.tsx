import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import AdminSecurityPage from './AdminSecurityPage';
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../../components/Layout', () => ({ default: ({ children }: { children: React.ReactNode }) => createElement('main', null, children) }));
vi.mock('../../components/security/AdminSecuritySection', () => ({ AdminSecuritySection: () => createElement('section', { 'data-testid': 'account-security' }) }));
describe('AdminSecurityPage', () => {
  it('presents account security without two-factor setup controls', () => {
    const markup = renderToStaticMarkup(createElement(AdminSecurityPage));
    expect(markup).toContain('security.title');
    expect(markup).toContain('data-testid="account-security"');
    expect(markup).not.toContain('Telegram');
    expect(markup).not.toContain('TOTP');
  });
});
