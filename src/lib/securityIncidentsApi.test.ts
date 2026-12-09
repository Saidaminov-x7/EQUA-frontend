import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './axios';
import { getApiTrafficTelemetry, getSecurityIncidentTrend, getSecurityIncidents, updateSecurityIncidentStatus } from './securityIncidentsApi';

vi.mock('./axios', () => ({ api: { get: vi.fn(), patch: vi.fn() } }));

describe('security incident API', () => {
  beforeEach(() => vi.clearAllMocks());

  it('accepts bounded frontend and backend traffic while rejecting verified identity claims', async () => {
    const response = {
      scope: 'frontend_and_backend_api', confidence: 'UNVERIFIED', timezone: 'UTC', retentionDays: 31, frontendIngestionEnabled: true,
      items: [{ day: '2026-11-20', backendCounts: { total: '4' }, frontendCounts: { GPT: '1' } }],
    };
    vi.mocked(api.get).mockResolvedValueOnce({ data: response });
    await expect(getApiTrafficTelemetry()).resolves.toEqual(response);
    vi.mocked(api.get).mockResolvedValueOnce({ data: { ...response, confidence: 'VERIFIED' } });
    await expect(getApiTrafficTelemetry()).rejects.toThrow();
    vi.mocked(api.get).mockResolvedValueOnce({ data: { ...response, items: null } });
    await expect(getApiTrafficTelemetry()).rejects.toThrow();
    vi.mocked(api.get).mockResolvedValueOnce({ data: { ...response, items: [{ day: '2026-11-20', backendCounts: { total: '4', rawUserAgent: 'GPTBot/1.0' }, frontendCounts: {} }] } });
    await expect(getApiTrafficTelemetry()).rejects.toThrow();
  });

  it('passes page, status, category, and severity filters to the read-only incident feed', async () => {
    const response = { items: [], page: 2, limit: 20, total: 31 };
    vi.mocked(api.get).mockResolvedValue({ data: response });
    await expect(getSecurityIncidents({ page: 2, limit: 20, status: 'OPEN', category: 'AUTHENTICATION_FAILURES', severity: 'MEDIUM', sourceType: 'NETWORK' })).resolves.toEqual(response);
    expect(api.get).toHaveBeenCalledWith('/admin/security/incidents', {
      params: { page: 2, limit: 20, status: 'OPEN', category: 'AUTHENTICATION_FAILURES', severity: 'MEDIUM', sourceType: 'NETWORK' },
    });
  });

  it('updates an incident with an optimistic revision guard', async () => {
    const response = { item: { id: 'incident-1', revision: 3, status: 'RESOLVED' }, history: [{ revision: 3, actorId: 'admin-id' }] };
    vi.mocked(api.patch).mockResolvedValue({ data: response });
    await expect(updateSecurityIncidentStatus('incident-1', { expectedRevision: 2, status: 'RESOLVED' })).resolves.toEqual(response);
    expect(api.patch).toHaveBeenCalledWith('/admin/security/incidents/incident-1/status', {
      expectedRevision: 2, status: 'RESOLVED',
    });
  });

  it('requests bounded incident trend windows and forwards applied filters', async () => {
    const response = { days: 30, from: '2026-10-20T00:00:00.000Z', to: '2026-11-19T00:00:00.000Z', timezone: 'UTC' as const, items: [] };
    vi.mocked(api.get).mockResolvedValueOnce({ data: response });
    await expect(getSecurityIncidentTrend({ days: 30, status: 'OPEN', category: 'RESOURCE_ID_PROBE', severity: 'HIGH', sourceType: 'ACCOUNT' })).resolves.toEqual(response);
    expect(api.get).toHaveBeenCalledWith('/admin/security/incidents/trend', {
      params: { days: 30, status: 'OPEN', category: 'RESOURCE_ID_PROBE', severity: 'HIGH', sourceType: 'ACCOUNT' },
    });
  });
});
