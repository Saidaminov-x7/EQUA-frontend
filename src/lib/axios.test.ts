import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_URL, isSameApiOrigin, refreshAccessToken } from './axios';
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { api } from './axios';
import { useAuthStore } from '../store/authStore';

describe('isSameApiOrigin', () => {
  it('allows relative API paths and same-origin absolute URLs', () => {
    expect(isSameApiOrigin('/auth/me', 'https://api.example.test/v1', 'https://api.example.test/v1')).toBe(true);
    expect(isSameApiOrigin('https://api.example.test/private', 'https://api.example.test/v1', 'https://api.example.test/v1')).toBe(true);
  });

  it('rejects absolute cross-origin URLs before the auth interceptor can attach a token', () => {
    expect(isSameApiOrigin('https://attacker.example/collect', 'https://api.example.test/v1', 'https://api.example.test/v1')).toBe(false);
  });

  it('rejects an overridden baseURL even when the request path is relative', () => {
    expect(isSameApiOrigin('/collect', 'https://attacker.example', 'https://api.example.test/v1')).toBe(false);
    expect(isSameApiOrigin(undefined, 'https://attacker.example', 'https://api.example.test/v1')).toBe(false);
  });

  it('fails closed for malformed URLs', () => {
    expect(isSameApiOrigin('http://[invalid', 'https://api.example.test', 'https://api.example.test')).toBe(false);
  });
});

describe('session refresh', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    useAuthStore.getState().logout();
  });

  it.each([401, 403])('does not refresh after a public login returns %s', async (status) => {
    const refresh = vi.spyOn(axios, 'post');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError('Denied', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'internal detail' }, status, statusText: 'Denied', headers: {}, config,
      });
    });
    await expect(api.post('/auth/login', {}, { adapter })).rejects.toMatchObject({ response: { status } });
    expect(refresh).not.toHaveBeenCalled();
    expect(adapter).toHaveBeenCalledOnce();
  });

  it('keeps the verified session and opens the dedicated setup page when admin TOTP is required', async () => {
    useAuthStore.getState().setAuth('verified-token', {
      id: 'admin-1',
      name: 'Admin',
      email: 'admin@example.test',
      role: 'USER',
      adminRole: 'SUPER_ADMIN',
    });
    const location = { pathname: '/', origin: 'https://equa.test', href: '' };
    vi.stubGlobal('window', { location });
    const refresh = vi.spyOn(axios, 'post');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError('Forbidden', 'ERR_BAD_REQUEST', config, undefined, {
        data: { code: 'ADMIN_TOTP_SETUP_REQUIRED', message: 'Set up two-factor authentication.' },
        status: 403,
        statusText: 'Forbidden',
        headers: {},
        config,
      });
    });

    await expect(api.get('/api/v1/admin/dashboard', { adapter })).rejects.toMatchObject({
      response: { status: 403, data: { code: 'ADMIN_TOTP_SETUP_REQUIRED' } },
    });

    expect(useAuthStore.getState().accessToken).toBe('verified-token');
    expect(location.href).toBe('/setup-admin-2fa');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('preserves rate-limit status without retrying or refreshing', async () => {
    const refresh = vi.spyOn(axios, 'post');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError('Rate limited', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'internal detail' }, status: 429, statusText: 'Too Many Requests', headers: {}, config,
      });
    });
    await expect(api.post('/auth/login', {}, { adapter })).rejects.toMatchObject({ response: { status: 429 } });
    expect(refresh).not.toHaveBeenCalled();
    expect(adapter).toHaveBeenCalledOnce();
  });

  it('preserves the authenticated session when a protected endpoint denies access with 403', async () => {
    useAuthStore.getState().setAuth('current-token', { id: '1', name: 'Admin', email: 'admin@example.test', role: 'ADMIN' });
    const refresh = vi.spyOn(axios, 'post');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError('Forbidden', 'ERR_BAD_REQUEST', config, undefined, {
        data: { message: 'Forbidden' }, status: 403, statusText: 'Forbidden', headers: {}, config,
      });
    });

    await expect(api.get('/protected', { adapter })).rejects.toMatchObject({ response: { status: 403 } });
    expect(refresh).not.toHaveBeenCalled();
    expect(useAuthStore.getState().accessToken).toBe('current-token');
  });

  it('does not restore the token or retry a request after logout during refresh', async () => {
    useAuthStore.getState().setAuth('old-token', { id: '1', name: 'Admin', email: 'admin@example.test', role: 'ADMIN' });
    vi.spyOn(axios, 'get').mockResolvedValue({ data: { csrfToken: 'csrf-token' } } as never);
    let finishRefresh!: (value: { data: { accessToken: string } }) => void;
    const refreshing = new Promise<{ data: { accessToken: string } }>((resolve) => { finishRefresh = resolve; });
    const refresh = vi.spyOn(axios, 'post').mockReturnValue(refreshing as never);
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
        data: {}, status: 401, statusText: 'Unauthorized', headers: {}, config,
      });
    });
    const request = api.get('/protected', { adapter }).catch((error: unknown) => error);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce());
    useAuthStore.getState().logout();
    finishRefresh({ data: { accessToken: 'new-token' } });
    const result = await request;
    expect(result).toBeInstanceOf(Error);
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(adapter).toHaveBeenCalledOnce();
  });

  it('shares one refresh for concurrent unauthorized requests', async () => {
    useAuthStore.getState().setAuth('old-token', { id: '1', name: 'Admin', email: 'admin@example.test', role: 'ADMIN' });
    vi.spyOn(axios, 'get').mockResolvedValue({ data: { csrfToken: 'csrf-token' } } as never);
    let finishRefresh!: (value: { data: { accessToken: string } }) => void;
    const refreshing = new Promise<{ data: { accessToken: string } }>((resolve) => { finishRefresh = resolve; });
    const refresh = vi.spyOn(axios, 'post').mockReturnValue(refreshing as never);
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      if (config.headers.Authorization === 'Bearer new-token') {
        return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config };
      }
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
        data: {}, status: 401, statusText: 'Unauthorized', headers: {}, config,
      });
    });
    const first = api.get('/protected-a', { adapter });
    const second = api.get('/protected-b', { adapter });
    await vi.waitFor(() => expect(adapter).toHaveBeenCalledTimes(2));
    expect(refresh).toHaveBeenCalledOnce();
    finishRefresh({ data: { accessToken: 'new-token' } });
    const responses = await Promise.all([first, second]);
    expect(responses.map((response) => response.status)).toEqual([200, 200]);
    expect(adapter).toHaveBeenCalledTimes(4);
    expect(useAuthStore.getState().accessToken).toBe('new-token');
  });
});

describe('configured production API', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('keeps the client mountable with a visible configuration error for an insecure production API URL', async () => {
    vi.stubEnv('DEV', false);
    vi.stubEnv('VITE_API_URL', 'http://api.example.test');
    vi.resetModules();
    const client = await import('./axios');
    expect(client.API_URL).toBe('/api/backend');
    expect(client.API_ORIGIN_CONFIGURATION_ERROR).toContain('Production API origin must use HTTPS');
  });

  it('allows an HTTP API origin only in the local runtime', async () => {
    vi.stubEnv('DEV', true);
    vi.stubEnv('VITE_API_URL', 'http://127.0.0.1:8080');
    vi.resetModules();
    await expect(import('./axios')).resolves.toHaveProperty('API_URL', '/api/backend');
  });
});

describe('shared refresh token rotation', () => {
  afterEach(() => vi.restoreAllMocks());

  it('uses the same-origin API proxy for cookie-based authentication', () => {
    expect(API_URL).toBe('/api/backend');
  });

  it('uses one refresh request for simultaneous startup and 401 recovery callers', async () => {
    vi.spyOn(axios, 'get').mockResolvedValue({ data: { csrfToken: 'csrf-token' } } as never);
    let finishRefresh!: (response: { data: { accessToken: string } }) => void;
    const pendingRefresh = new Promise<{ data: { accessToken: string } }>((resolve) => {
      finishRefresh = resolve;
    });
    const post = vi.spyOn(axios, 'post').mockReturnValue(pendingRefresh as never);

    const startupRestore = refreshAccessToken();
    const unauthorizedRecovery = refreshAccessToken();
    await vi.waitFor(() => expect(post).toHaveBeenCalledOnce());

    finishRefresh({ data: { accessToken: 'refreshed-access-token' } });
    await expect(Promise.all([startupRestore, unauthorizedRecovery])).resolves.toEqual([
      'refreshed-access-token',
      'refreshed-access-token',
    ]);
  });
});
