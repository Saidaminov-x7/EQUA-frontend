// src/hooks/useAuth.ts

import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { api, getAuthGeneration, isAuthGenerationCurrent, refreshAccessToken, scheduleProactiveRefresh } from '../lib/axios';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'SUPPORT']);

export function hasAdminAccess(user: { role?: string; adminRole?: string | null }) {
  return user.role === 'ADMIN' || ADMIN_ROLES.has(user.adminRole ?? '');
}

export const useInitAuth = () => {
  const { setAuth, setInitialized } = useAuthStore();

  useEffect(() => {
    const init = async () => {
      const generation = getAuthGeneration();
      try {
        // Reuse the same refresh operation as parallel protected requests.
        const accessToken = await refreshAccessToken();

        const { data: user } = await api.get('/auth/me', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!isAuthGenerationCurrent(generation) || !hasAdminAccess(user)) {
          setInitialized();
          return;
        }

        setAuth(accessToken, user);
        // Запускаем proactive refresh — токен обновится за 5 мин до истечения
        scheduleProactiveRefresh(accessToken);
      } catch {
        setInitialized();
      }
    };

    init();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
};

export const useAuth = () => {
  const { user, accessToken, isInitialized, logout } = useAuthStore();
  return {
    user,
    accessToken,
    isInitialized,
    isAdmin: user ? hasAdminAccess(user) : false,
    isAuthenticated: !!accessToken && !!user,
    logout,
  };
};
