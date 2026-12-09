import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './axios';
import { applySecurityPolicy, previewSecurityPolicy } from './securityPoliciesApi';

vi.mock('./axios', () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }));

describe('versioned security policy API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('previews adaptive rate-limit and public crawler access together without applying', async () => {
    const response = { writesPerformed: false, proposed: { adaptiveRateLimitEnabled: true, publicCrawlerDiscoveryEnabled: false } };
    vi.mocked(api.post).mockResolvedValue({ data: response });
    await expect(previewSecurityPolicy({ adaptiveRateLimitEnabled: true, publicCrawlerDiscoveryEnabled: false })).resolves.toEqual(response);
    expect(api.post).toHaveBeenCalledWith('/admin/security/policies/preview', { config: response.proposed });
  });

  it('applies both fields with the expected revision and reason', async () => {
    const config = { adaptiveRateLimitEnabled: false, publicCrawlerDiscoveryEnabled: true };
    const response = { revision: 4, config };
    vi.mocked(api.patch).mockResolvedValue({ data: response });
    await expect(applySecurityPolicy({ expectedRevision: 3, config, reason: 'Maintain the reviewed public discovery policy' })).resolves.toEqual(response);
    expect(api.patch).toHaveBeenCalledWith('/admin/security/policies', {
      expectedRevision: 3,
      config,
      reason: 'Maintain the reviewed public discovery policy',
    });
  });
});
