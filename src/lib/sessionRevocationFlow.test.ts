import { describe, expect, it, vi } from 'vitest';
import type { AuthSession } from './authApi';
import {
  ACTIVE_SESSIONS_QUERY_OPTIONS,
  confirmSessionRevocation,
  finishSessionRevocation,
  getSessionRevokeButtonState,
} from './sessionRevocationFlow';

const session: AuthSession = {
  id: 'session-123', userAgent: 'Chrome on Windows', ipAddress: null,
  createdAt: '2026-11-20T10:00:00.000Z', lastSeenAt: '2026-11-21T10:00:00.000Z',
  expiresAt: '2026-11-28T10:00:00.000Z', current: false,
};

describe('session revocation flow', () => {
  it('keeps the active device list fresh when sessions change on another device', () => {
    expect(ACTIVE_SESSIONS_QUERY_OPTIONS).toEqual({
      staleTime: 0,
      refetchOnMount: 'always',
      refetchOnWindowFocus: true,
      refetchInterval: 15_000,
    });
  });

  it('does not submit a duplicate revoke while the mutation is pending', () => {
    const submit = vi.fn();

    confirmSessionRevocation(session, true, submit);

    expect(submit).not.toHaveBeenCalled();
    expect(getSessionRevokeButtonState(true, session.id, session.id)).toEqual({ disabled: true, loading: true });
    expect(getSessionRevokeButtonState(true, session.id, 'other-session')).toEqual({ disabled: true, loading: false });
    expect(getSessionRevokeButtonState(false, undefined, session.id)).toEqual({ disabled: false, loading: false });
  });

  it('submits only the selected session after confirmation', () => {
    const submit = vi.fn();

    confirmSessionRevocation(session, false, submit);
    confirmSessionRevocation(null, false, submit);

    expect(submit).toHaveBeenCalledOnce();
    expect(submit).toHaveBeenCalledWith(session.id);
  });

  it('refreshes the list and reports success for another device', async () => {
    const order: string[] = [];
    await finishSessionRevocation(false, {
      invalidateSessions: async () => { order.push('refresh'); },
      logout: async () => { order.push('logout'); },
      clearAuth: () => { order.push('clear-auth'); },
      navigateToLogin: () => { order.push('login'); },
      showOtherSessionSuccess: () => { order.push('success'); },
      showCurrentSessionSuccess: () => { order.push('current-success'); },
    });

    expect(order).toEqual(['refresh', 'success']);
  });

  it('clears local auth and redirects after revoking the current device, even if cookie clearing fails', async () => {
    const order: string[] = [];
    await finishSessionRevocation(true, {
      invalidateSessions: async () => { order.push('refresh'); },
      logout: async () => { order.push('logout'); throw new Error('network unavailable'); },
      clearAuth: () => { order.push('clear-auth'); },
      navigateToLogin: () => { order.push('login'); },
      showOtherSessionSuccess: () => { order.push('success'); },
      showCurrentSessionSuccess: () => { order.push('current-success'); },
    });

    expect(order).toEqual(['current-success', 'logout', 'clear-auth', 'login']);
  });
});
