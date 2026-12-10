import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AdminSecuritySection } from './AdminSecuritySection';

describe('AdminSecuritySection', () => {
  it('shows the active password-only sign-in method', () => {
    const markup = renderToStaticMarkup(createElement(AdminSecuritySection));
    expect(markup).toContain('Account security');
    expect(markup).toContain('Sign-in uses your email and password.');
    expect(markup).not.toContain('TOTP');
    expect(markup).not.toContain('Telegram');
  });
});
