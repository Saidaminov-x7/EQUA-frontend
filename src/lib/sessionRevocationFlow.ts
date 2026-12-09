import type { AuthSession } from './authApi';

export const ACTIVE_SESSIONS_QUERY_OPTIONS = {
  staleTime: 0,
  refetchOnMount: 'always',
  refetchOnWindowFocus: true,
  refetchInterval: 15_000,
} as const;

export function getSessionRevokeButtonState(isPending: boolean, pendingSessionId: string | undefined, sessionId: string) {
  return { disabled: isPending, loading: isPending && pendingSessionId === sessionId };
}

export function confirmSessionRevocation(
  session: AuthSession | null,
  isPending: boolean,
  submit: (sessionId: string) => void,
) {
  if (session && !isPending) submit(session.id);
}

export async function finishSessionRevocation(
  current: boolean,
  actions: {
    invalidateSessions: () => Promise<unknown>;
    logout: () => Promise<unknown>;
    clearAuth: () => void;
    navigateToLogin: () => void;
    showOtherSessionSuccess: () => void;
    showCurrentSessionSuccess: () => void;
  },
) {
  if (!current) {
    await actions.invalidateSessions();
    actions.showOtherSessionSuccess();
    return;
  }

  actions.showCurrentSessionSuccess();
  await actions.logout().catch(() => undefined);
  actions.clearAuth();
  actions.navigateToLogin();
}
