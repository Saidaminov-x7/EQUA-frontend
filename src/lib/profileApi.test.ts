import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './axios';
import { getProfileApi } from './profileApi';

vi.mock('./axios', () => ({ api: { get: vi.fn() } }));

describe('getProfileApi', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loads the authenticated administrator from the existing auth endpoint', async () => {
    const profile = { id: 'admin-1', email: 'admin@example.test', adminRole: 'SUPER_ADMIN' };
    vi.mocked(api.get).mockResolvedValue({ data: profile } as never);

    await expect(getProfileApi()).resolves.toEqual(profile);
    expect(api.get).toHaveBeenCalledOnce();
    expect(api.get).toHaveBeenCalledWith('/auth/me');
  });
});
