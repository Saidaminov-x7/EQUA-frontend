// src/lib/axios.ts
// Axios with JWT interceptor. On 401: POST /auth/refresh then retry.
// Refresh token хранится в httpOnly cookie бэкенда (безопасно от XSS)
// Access token хранится в памяти Zustand store

import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { resolveAdminApiOriginWithFallback } from './apiOrigin';

const isLocalRuntime = import.meta.env.DEV || import.meta.env.VITE_EQUA_RUNTIME_TARGET === 'local';
export const API_ORIGIN_CONFIGURATION_ERROR = resolveAdminApiOriginWithFallback(
  import.meta.env.VITE_API_URL || '', isLocalRuntime, 'https://api-production-7481b3b7.up.railway.app',
).error;
const API_URL = '/api/backend';
export { API_URL };
const PROACTIVE_REFRESH_BEFORE_MS = 5 * 60 * 1000; // 5 минут
let csrfToken: string | null = null;
let csrfTokenExpiresAt = 0;
let csrfTokenRequest: Promise<string> | null = null;

async function getCsrfToken(): Promise<string> {
  if (csrfToken && Date.now() < csrfTokenExpiresAt) return csrfToken;
  csrfToken = null;
  if (!csrfTokenRequest) {
    csrfTokenRequest = axios.get<{ csrfToken: string }>(`${API_URL}/auth/csrf`, { withCredentials: true })
      .then(({ data }) => {
        csrfToken = data.csrfToken;
        csrfTokenExpiresAt = Date.now() + 50 * 60 * 1000;
        return data.csrfToken;
      })
      .finally(() => { csrfTokenRequest = null; });
  }
  return csrfTokenRequest;
}

/** Декодирует JWT payload без верификации (только для чтения exp) */
function decodeJwtExp(token: string): number | null {
  try {
    const base64 = token.split('.')[1];
    const payload = JSON.parse(atob(base64.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

let proactiveRefreshTimer: ReturnType<typeof setTimeout> | null = null;
let authGeneration = 0;
let refreshPromise: Promise<string> | null = null;

useAuthStore.subscribe((state, previousState) => {
  if (previousState.accessToken && !state.accessToken) {
    authGeneration += 1;
    if (proactiveRefreshTimer) clearTimeout(proactiveRefreshTimer);
    proactiveRefreshTimer = null;
  }
});

/** Keep refresh-cookie rotation single-flight across startup, timer and 401 flows. */
export function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    const generation = authGeneration;
    refreshPromise = getCsrfToken().then((csrfTokenValue) => axios.post<{ accessToken: string }>(
      `${API_URL}/auth/refresh`,
      {},
      { withCredentials: true, headers: { 'csrf-token': csrfTokenValue } },
    )).then(({ data }) => {
      if (generation !== authGeneration) throw new Error('Session changed while refreshing');
      return data.accessToken;
    }).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export function getAuthGeneration(): number { return authGeneration; }
export function isAuthGenerationCurrent(generation: number): boolean { return generation === authGeneration; }

/** Запускает таймер proactive refresh — обновит токен за 5 мин до истечения */
export function scheduleProactiveRefresh(token: string) {
  if (proactiveRefreshTimer) clearTimeout(proactiveRefreshTimer);
  const exp = decodeJwtExp(token);
  if (!exp) return;
  const delay = exp - Date.now() - PROACTIVE_REFRESH_BEFORE_MS;
  if (delay <= 0) return;
  const generation = authGeneration;
  proactiveRefreshTimer = setTimeout(async () => {
    try {
      const accessToken = await refreshAccessToken();
      if (generation !== authGeneration || !useAuthStore.getState().accessToken) return;
      useAuthStore.getState().setToken(accessToken);
      scheduleProactiveRefresh(accessToken);
    } catch {
      // Если proactive refresh упал — ждём 401 от interceptor
    }
  }, delay);
}

const getAuthToken = () => useAuthStore.getState().accessToken;

/** Prevent credentials from being attached if a caller passes an absolute URL. */
export function isSameApiOrigin(requestUrl: string | undefined, baseURL = API_URL, trustedApiUrl = API_URL): boolean {
  try {
    const runtimeOrigin = typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
    const trustedApi = new URL(trustedApiUrl, runtimeOrigin);
    const base = new URL(baseURL, runtimeOrigin);
    const target = new URL(requestUrl || '', base);
    return base.origin === trustedApi.origin && target.origin === trustedApi.origin;
  } catch {
    return false;
  }
}

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async (config) => {
    if (!isSameApiOrigin(config.url, config.baseURL || API_URL)) {
      // Never allow the shared authenticated client to send a request cross-origin.
      throw new Error('Cross-origin requests are not allowed by the admin API client.');
    }
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if ((config.url || '').includes('/auth/logout') && typeof window !== 'undefined') {
      config.headers['csrf-token'] = await getCsrfToken();
    }
    return config;
  },
  (error) => Promise.reject(error),
);

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else if (token) prom.resolve(token);
  });
  failedQueue = [];
};

const PUBLIC_AUTH_PATHS = new Set([
  '/auth/login',
  '/auth/login/verify-totp',
  '/auth/register',
  '/auth/google',
  '/auth/verify-2fa',
  '/auth/resend-2fa',
  '/auth/refresh',
  '/auth/logout',
]);

function isPublicAuthRequest(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const runtimeOrigin = typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
    const path = new URL(url, new URL(API_URL, runtimeOrigin)).pathname.replace(/\/$/, '');
    return PUBLIC_AUTH_PATHS.has(path);
  } catch {
    return false;
  }
}

function clearAuthAndRedirect() {
  useAuthStore.getState().logout();
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 429) return Promise.reject(error);

    const status = error.response?.status;
    if ((status !== 401 && status !== 403) || isPublicAuthRequest(originalRequest?.url)) {
      return Promise.reject(error);
    }

    if (status === 403) {
      const responseData = error.response?.data as { code?: unknown } | undefined;
      if (responseData?.code === 'ADMIN_TOTP_SETUP_REQUIRED') {
        if (typeof window !== 'undefined' && window.location.pathname !== '/setup-admin-2fa') {
          window.location.href = '/setup-admin-2fa';
        }
        return Promise.reject(error);
      }

      return Promise.reject(error);
    }

    if (originalRequest?._retry) {
      clearAuthAndRedirect();
      return Promise.reject(error);
    }

    if (isRefreshing) {
      originalRequest._retry = true;
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;
    const generation = authGeneration;

    try {
      const newToken = await refreshAccessToken();
      if (generation !== authGeneration) throw new Error('Session changed while refreshing');
      useAuthStore.getState().setToken(newToken);
      scheduleProactiveRefresh(newToken);
      processQueue(null, newToken);

      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      // Если refresh токен тоже невалиден — разлогиниваем
      if (generation === authGeneration && axios.isAxiosError(refreshError) && (refreshError.response?.status === 401 || refreshError.response?.status === 403)) {
        clearAuthAndRedirect();
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
