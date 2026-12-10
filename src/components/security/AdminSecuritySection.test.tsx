import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AdminSecuritySection } from './AdminSecuritySection';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

describe('AdminSecuritySection', () => {
  it('shows the active password-only sign-in method', () => {
    const markup = renderToStaticMarkup(createElement(AdminSecuritySection));
    expect(markup).toContain('security.title');
    expect(markup).toContain('security.description');
    expect(markup).not.toContain('TOTP');
    expect(markup).not.toContain('Telegram');
  });
});
