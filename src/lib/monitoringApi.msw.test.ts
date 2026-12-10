import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { getBackendMonitoringSnapshot } from './monitoringApi';
import { api } from './axios';

const snapshot = {
  service: 'backend',
  status: 'available',
  scope: 'instance-local',
  window: 'since-process-start',
  generatedAt: '2026-11-22T10:00:00.000Z',
  release: 'test-release',
  environment: 'test',
  sentry: 'not_configured',
  metrics: [{
    name: 'equa_http_requests_total',
    help: 'Requests completed.',
    type: 'counter',
    values: [{ metricName: 'equa_http_requests_total', labels: { method: 'GET', route: '/health', status_code: '200' }, value: 4 }],
  }],
} as const;

const server = setupServer(
  http.get('*/admin/monitoring/metrics', () => HttpResponse.json(snapshot)),
);

const originalBaseUrl = api.defaults.baseURL;

beforeAll(() => {
  api.defaults.baseURL = 'http://localhost';
  server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => server.resetHandlers());
afterAll(() => {
  api.defaults.baseURL = originalBaseUrl;
  server.close();
});

describe('backend monitoring API with MSW', () => {
  it('normalizes the backend metricLabels wire format for page consumers', async () => {
    const result = await getBackendMonitoringSnapshot();
    expect(result).toMatchObject({
      service: 'backend',
      scope: 'instance-local',
      window: 'since-process-start',
      metrics: [{ name: 'equa_http_requests_total' }],
    });
    expect(result.metrics[0].values[0]).toMatchObject({
      metricName: 'equa_http_requests_total',
      labels: { method: 'GET', route: '/health', status_code: '200' },
      value: 4,
    });
  });

  it('surfaces protected API failures instead of fabricating metrics', async () => {
    server.use(http.get('*/admin/monitoring/metrics', () => HttpResponse.json({ message: 'forbidden' }, { status: 403 })));
    server.use(http.get('http://localhost/api/backend/auth/csrf', () => HttpResponse.json({ csrfToken: 'csrf-test' })));
    await expect(getBackendMonitoringSnapshot()).rejects.toMatchObject({ response: { status: 403 } });
  });

  it('rejects a successful response with an invalid metrics shape', async () => {
    server.use(http.get('*/admin/monitoring/metrics', () => HttpResponse.json({ ...snapshot, metrics: null })));
    await expect(getBackendMonitoringSnapshot()).rejects.toThrow('Invalid monitoring metrics response');
  });

  it('normalizes Prometheus metricLabels from the backend into page labels', async () => {
    server.use(http.get('*/admin/monitoring/metrics', () => HttpResponse.json({
      ...snapshot,
      metrics: [{
        ...snapshot.metrics[0],
        values: [{ metricName: 'equa_http_requests_total', metricLabels: { method: 'POST', route: '/orders', status_code: '503' }, value: 2 }],
      }],
    })));

    const result = await getBackendMonitoringSnapshot();
    expect(result.metrics[0].values[0]).toMatchObject({
      metricName: 'equa_http_requests_total',
      labels: { method: 'POST', route: '/orders', status_code: '503' },
      value: 2,
    });
  });
});
