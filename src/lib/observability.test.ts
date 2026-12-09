import { describe, expect, it, vi } from 'vitest';
import type { Event } from '@sentry/react';

const sentryMocks = vi.hoisted(() => ({
  withScope: vi.fn(),
  captureException: vi.fn(),
  setTag: vi.fn(),
}));
vi.mock('@sentry/react', () => sentryMocks);

import { captureAdminException, sanitizeAdminSentryEvent } from './observability';

describe('admin Sentry privacy filter', () => {
  it('drops user/request context and redacts arbitrary exception text', () => {
    const event = {
      message: 'failed for password=demo-secret',
      user: { email: 'person@example.test' },
      request: { headers: { authorization: 'Bearer demo-secret' }, url: 'https://admin.example.test/?token=demo-secret' },
      extra: { refreshToken: 'demo-secret' },
      breadcrumbs: [{ message: 'authorization=demo-secret' }],
      contexts: { user: { email: 'person@example.test' }, runtime: { name: 'browser' } },
      exception: { values: [{ type: 'Error', value: 'reset token demo-secret' }] },
    } as Event;

    const result = sanitizeAdminSentryEvent(event);

    expect(result).not.toHaveProperty('user');
    expect(result).not.toHaveProperty('request');
    expect(result).not.toHaveProperty('extra');
    expect(result).not.toHaveProperty('breadcrumbs');
    expect(result.contexts).not.toHaveProperty('user');
    expect(result.contexts).toHaveProperty('runtime', { name: 'browser' });
    expect(result.message).toBe('Admin Panel error');
    expect(result.exception?.values?.[0]).toMatchObject({ type: 'Error', value: '[redacted]' });
    expect(JSON.stringify(result)).not.toContain('demo-secret');
  });

  it('captures boundary errors with a source tag for configured sanitized Sentry', () => {
    const error = new Error('component failed');
    sentryMocks.withScope.mockImplementation((callback) => {
      (callback as unknown as (scope: { setTag: typeof sentryMocks.setTag }) => void)({ setTag: sentryMocks.setTag });
    });

    captureAdminException(error);

    expect(sentryMocks.setTag).toHaveBeenCalledWith('source', 'admin-error-boundary');
    expect(sentryMocks.captureException).toHaveBeenCalledWith(error);
  });
});
