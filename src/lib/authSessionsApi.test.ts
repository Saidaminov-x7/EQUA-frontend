import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ get: vi.fn(), delete: vi.fn() }));
vi.mock('./axios', () => ({ api: { get: mocks.get, delete: mocks.delete } }));

import {
  getAdminDeviceSessionsApi,
  getAuthSessionsApi,
  revokeAdminDeviceSessionApi,
  revokeAuthSessionApi,
} from './authApi';

describe('admin auth session API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loads only active sessions from the authenticated account endpoint', async () => {
    const sessions = [{ id: 'session-1', current: true }];
    mocks.get.mockResolvedValue({ data: sessions });

    await expect(getAuthSessionsApi()).resolves.toBe(sessions);
    expect(mocks.get).toHaveBeenCalledWith('/auth/sessions');
  });

  it('revokes the selected session and URL-encodes its identifier', async () => {
    const result = { success: true, current: false };
    mocks.delete.mockResolvedValue({ data: result });

    await expect(revokeAuthSessionApi('session/id')).resolves.toBe(result);
    expect(mocks.delete).toHaveBeenCalledWith('/auth/sessions/session%2Fid');
  });

  it('uses the super-admin device endpoints for sessions across admin accounts', async () => {
    const sessions = [{ id: 'session-2', userId: 'admin-2', user: { email: 'admin2@example.test' } }];
    mocks.get.mockResolvedValue({ data: sessions });
    mocks.delete.mockResolvedValue({ data: { success: true, current: false } });

    await expect(getAdminDeviceSessionsApi()).resolves.toBe(sessions);
    await expect(revokeAdminDeviceSessionApi('session-2')).resolves.toEqual({ success: true, current: false });
    expect(mocks.get).toHaveBeenCalledWith('/admin/device-sessions');
    expect(mocks.delete).toHaveBeenCalledWith('/admin/device-sessions/session-2');
  });
});
