import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ApiConfigurationError } from './components/ApiConfigurationError';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? _key,
  }),
}));

describe('API configuration error screen', () => {
  it('renders a localized-infrastructure error screen with diagnostic detail', () => {
    const markup = renderToStaticMarkup(createElement(ApiConfigurationError, { reason: 'Production API origin must use HTTPS' }));
    expect(markup).toContain('API configuration error');
    expect(markup).toContain('The API address is invalid. Contact your administrator.');
    expect(markup).toContain('Production API origin must use HTTPS');
  });
});
