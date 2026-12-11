import { chromium } from '@playwright/test';

const origin = process.env.LOMFINI_ADMIN_E2E_ORIGIN || 'http://127.0.0.1:53677';
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
  const apiRequests = [];
  await page.route('**/api/backend/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api/backend', '');
    apiRequests.push({ path, method: request.method() });

    if (path === '/auth/refresh') return route.fulfill({ json: { accessToken: 'qa-fixture' } });
    if (path === '/auth/admin/totp/status') return route.fulfill({ json: { enabled: true, unusedRecoveryCodes: 8 } });
    if (path === '/auth/me') return route.fulfill({ json: { id: 'qa-admin', name: 'QA', role: 'ADMIN', adminRole: 'ADMIN' } });
    if (path === '/admin/monitoring/metrics') {
      return route.fulfill({ json: {
        service: 'backend', status: 'available', scope: 'instance-local', window: 'since-process-start',
        generatedAt: new Date().toISOString(), release: 'fixture-release', environment: 'test', sentry: 'not_configured',
        metrics: [
          { name: 'lomfini_http_requests_total', help: 'Requests completed.', type: 'counter', values: [
            { metricName: 'lomfini_http_requests_total', metricLabels: { method: 'GET', route: '/api/catalog', status_code: '200' }, value: 3 },
          ] },
          { name: 'lomfini_http_request_duration_seconds', help: 'Request duration.', type: 'histogram', values: [
            { metricName: 'lomfini_http_request_duration_seconds_bucket', metricLabels: { method: 'GET', route: '/api/catalog', status_code: '200', le: '0.1' }, value: 3 },
            { metricName: 'lomfini_http_request_duration_seconds_bucket', metricLabels: { method: 'GET', route: '/api/catalog', status_code: '200', le: '+Inf' }, value: 3 },
          ] },
        ],
      } });
    }
    if (path === '/admin/system/health') {
      return route.fulfill({ json: {
        status: 'HEALTHY', uptimeSeconds: 120, backend: { status: 'UP', latencyMs: 4 },
        database: { status: 'UP', latencyMs: 3 }, redis: { status: 'UP', latencyMs: 2 },
        memory: { rssMb: 50, heapUsedMb: 20, heapTotalMb: 40, heapUsagePercent: 50 },
        nodeVersion: 'test', timestamp: new Date().toISOString(),
      } });
    }
    return route.fulfill({ json: [] });
  });

  await page.goto(`${origin}/monitoring`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('main').getByRole('heading', { name: 'LOMFINI Monitoring' }).waitFor({ state: 'visible' });
  await page.getByText('No data', { exact: true }).first().waitFor({ state: 'visible' });
  await page.getByText('HTTP requests by route').waitFor({ state: 'visible' });
  await page.getByText('/api/catalog', { exact: true }).waitFor({ state: 'visible' });

  const desktop = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  if (desktop.document > desktop.viewport) throw new Error('Desktop monitoring page has horizontal overflow');
  await page.setViewportSize({ width: 375, height: 812 });
  const mobile = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  if (mobile.document > mobile.viewport) throw new Error('Mobile monitoring page has horizontal overflow');
  if (!apiRequests.some((request) => request.path === '/admin/monitoring/metrics' && request.method === 'GET')) {
    throw new Error('Monitoring page did not request the protected backend metrics endpoint');
  }

  console.log('PASS monitoring page: protected metrics, truthful no-data state, request table, desktop/mobile layout');
  await page.close();

  const denied = await browser.newPage();
  await denied.addInitScript(() => localStorage.setItem('i18nextLng', 'en'));
  await denied.route('**/api/backend/**', async (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/backend', '');
    if (path === '/auth/refresh') return route.fulfill({ json: { accessToken: 'qa-fixture' } });
    if (path === '/auth/me') return route.fulfill({ json: { id: 'qa-user', name: 'QA', role: 'USER', adminRole: null } });
    return route.fulfill({ json: [] });
  });
  await denied.goto(`${origin}/monitoring`, { waitUntil: 'domcontentloaded' });
  await denied.getByRole('main').getByRole('heading', { name: 'Admin sign in' }).waitFor({ state: 'visible' });
  console.log('PASS monitoring access: non-admin role is denied');
  await denied.close();
} finally {
  await browser.close();
}
