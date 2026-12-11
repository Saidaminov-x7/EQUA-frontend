import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const origin = process.env.LOMFINI_ADMIN_E2E_ORIGIN || 'http://127.0.0.1:5178';
const apiPrefix = process.env.LOMFINI_ADMIN_E2E_API_PREFIX || '/api/backend';
const allRoutes = [
  '/', '/login', '/products/new', '/products/edit/fixture', '/products', '/categories',
  '/imports', '/orders', '/reviews', '/finance', '/commerce/promo-codes', '/media', '/setup-admin-2fa',
  '/users', '/users/fixture', '/audit-log', '/knowledge', '/visual-search/audit',
  '/notifications', '/analytics', '/error-logs', '/profile', '/settings',
  '/settings/general', '/settings/announcements', '/settings/devices', '/settings/staff', '/settings/admin-security', '/monitoring',
  '/system/health', '/system/security', '/system/integrations', '/not-found-audit',
];
const requestedRoutes = (process.env.LOMFINI_ADMIN_E2E_ROUTES || '').split(',').map((route) => route.trim()).filter(Boolean);
const routes = requestedRoutes.length ? allRoutes.filter((route) => requestedRoutes.includes(route)) : allRoutes;
if (requestedRoutes.length && routes.length !== requestedRoutes.length) throw new Error(`Unknown route filter: ${requestedRoutes.filter((route) => !allRoutes.includes(route)).join(', ')}`);
const locales = (process.env.LOMFINI_ADMIN_E2E_LOCALES || 'ru').split(',').map((locale) => locale.trim()).filter(Boolean);
const viewports = [{ name: 'mobile', width: 375, height: 812 }, { name: 'desktop', width: 1440, height: 900 }];
const browser = await chromium.launch({ headless: true });
const failures = [];
const fixtureAdminRole = process.env.LOMFINI_ADMIN_E2E_ADMIN_ROLE || 'SUPER_ADMIN';
const screenshotDir = 'artifacts/admin-page-layout-sweep';
await mkdir(screenshotDir, { recursive: true });
let checkedStates = 0;
let checkedControls = 0;

try {
  for (const locale of locales) {
    const page = await browser.newPage({ viewport: viewports[0] });
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
    await page.addInitScript((language) => {
      localStorage.setItem('i18nextLng', language);
      localStorage.setItem('lomfini-admin-theme', 'dark');
    }, locale);
    await page.route(`**${apiPrefix}/**`, async (route) => {
      const path = new URL(route.request().url()).pathname.replace(apiPrefix, '');
      if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'qa-fixture' } });
      if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'qa-admin', name: 'QA Fixture', role: 'ADMIN', adminRole: fixtureAdminRole } });
      if (path.endsWith('/dashboard')) return route.fulfill({ json: { products: { published: 0, pendingReview: 0, rejected: 0 }, orders: { total: 0 }, users: { total: 0 }, finance: { revenue: 0, netProfit: 0, expenses: 0 } } });
      if (path.endsWith('/system/health')) return route.fulfill({ json: { status: 'HEALTHY', uptimeSeconds: 60, backend: { status: 'UP', latencyMs: 1 }, database: { status: 'UP', latencyMs: 1 }, redis: { status: 'UP', latencyMs: 1 }, memory: { rssMb: 1, heapUsedMb: 1, heapTotalMb: 2, heapUsagePercent: 50 }, nodeVersion: 'fixture', timestamp: new Date().toISOString() } });
      if (path.endsWith('/admin/monitoring/metrics')) return route.fulfill({ json: { service: 'backend', status: 'available', scope: 'instance-local', window: 'since-process-start', generatedAt: new Date().toISOString(), release: 'fixture', environment: 'test', sentry: 'not_configured', metrics: [{ name: 'lomfini_http_requests_total', help: 'Requests completed.', type: 'counter', values: [{ metricName: 'lomfini_http_requests_total', metricLabels: { method: 'GET', route: '/health', status_code: '200' }, value: 4 }] }] } });
      if (path.endsWith('/auth/admin/totp/status')) {
        const telegramOnlyRoute = page.url().endsWith('/setup-admin-2fa') || page.url().endsWith('/settings/admin-security');
        return route.fulfill({ json: { enabled: !telegramOnlyRoute, unusedRecoveryCodes: telegramOnlyRoute ? 0 : 8 } });
      }
      if (path.endsWith('/products')) return route.fulfill({ json: { items: [], pagination: { page: 1, limit: 15, total: 0, pages: 0 } } });
      if (path.endsWith('/categories') || path.endsWith('/orders') || path.endsWith('/staff') || path.endsWith('/integration-diagnostics') || path.endsWith('/sessions')) return route.fulfill({ json: [] });
      if (path.endsWith('/reviews')) return route.fulfill({ json: { items: [], pagination: { page: 1, pages: 1, total: 0 } } });
      if (path.endsWith('/admin/users')) return route.fulfill({ json: { items: [], total: 0, page: 1, limit: 15, totalPages: 0 } });
      if (path.endsWith('/admin/users/fixture')) return route.fulfill({ json: { id: 'fixture', name: 'QA Fixture', email: 'qa@example.test', phone: '', role: 'USER', verified: true, isBlocked: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } });
      if (path.endsWith('/activity') || path.endsWith('/audit-logs')) return route.fulfill({ json: { items: [], total: 0, page: 1, limit: 20, totalPages: 0 } });
      if (path.endsWith('/ai-sessions')) return route.fulfill({ json: { aiSessions: [] } });
      if (path.endsWith('/notifications')) return route.fulfill({ json: { items: [], unreadCount: 0 } });
      if (path.endsWith('/site-settings')) return route.fulfill({ json: { announcementMessages: [], announcementIntervalSeconds: 5, announcementFontSize: 14, announcementBold: false, announcementItalic: false } });
      if (path.endsWith('/media')) return route.fulfill({ json: { items: [], total: 0, usedBytes: 0 } });
      return route.fulfill({ json: { items: [], data: [], total: 0, page: 1, limit: 20, totalPages: 0, meta: { total: 0, page: 1, limit: 20, totalPages: 0 } } });
    });

    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const route of routes) {
        const beforePageErrors = pageErrors.length;
        const beforeConsoleErrors = consoleErrors.length;
        try {
          await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
          await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 7000 }).catch(() => {});
          await page.locator('main').first().waitFor({ state: 'visible', timeout: 12000 });
          await page.waitForFunction(() => (document.querySelector('main')?.innerText.trim().length ?? 0) >= 8, null, { timeout: 8000 });
          if (route === '/settings/admin-security' && fixtureAdminRole !== 'SUPER_ADMIN') {
            const protectedPageText = await page.locator('main').innerText();
            if (!protectedPageText.includes('Страница не найдена') || protectedPageText.includes('Telegram')) throw new Error('Admin security page was exposed to a non-SUPER_ADMIN role');
          }
          if (route === '/setup-admin-2fa' && fixtureAdminRole === 'SUPER_ADMIN') {
            const requiredHeading = locale.startsWith('uz')
              ? 'Davom etish uchun qayta kiring'
              : locale.startsWith('en') ? 'Sign in again to continue' : 'Подтвердите вход заново';
            await page.getByRole('heading', { name: requiredHeading }).waitFor({ state: 'visible' });
          }
          if (route === '/monitoring') {
            const requestRow = page.locator('tbody tr').filter({ hasText: '/health' });
            const rowText = await requestRow.first().innerText();
            if (!rowText.includes('/health') || !rowText.includes('4')) {
              throw new Error(`Monitoring did not render normalized metricLabels data: ${rowText}`);
            }
          }
          if (route === '/media') {
            const viewLabels = locale.startsWith('uz')
              ? { grid: 'Panjara', list: "Ro'yxat" }
              : locale.startsWith('en') ? { grid: 'Grid', list: 'List' } : { grid: 'Сетка', list: 'Список' };
            const gridButton = page.getByRole('button', { name: viewLabels.grid, exact: true });
            const listButton = page.getByRole('button', { name: viewLabels.list, exact: true });
            await gridButton.waitFor({ state: 'visible' });
            if (await gridButton.getAttribute('aria-pressed') !== 'true' || await listButton.getAttribute('aria-pressed') !== 'false') {
              throw new Error('Media view controls do not expose the initial grid selection');
            }
            await listButton.click();
            if (await listButton.getAttribute('aria-pressed') !== 'true' || await gridButton.getAttribute('aria-pressed') !== 'false') {
              throw new Error('Selecting list view did not update the pressed state');
            }
            await gridButton.click();
            if (await gridButton.getAttribute('aria-pressed') !== 'true' || await listButton.getAttribute('aria-pressed') !== 'false') {
              throw new Error('Selecting grid view did not restore the pressed state');
            }
          }
          if (route === '/settings/admin-security' && fixtureAdminRole === 'SUPER_ADMIN') {
            const telegramStatus = locale.startsWith('uz')
              ? 'Telegram orqali tasdiqlash yoqilgan'
              : locale.startsWith('en') ? 'Enabled via Telegram verification' : 'Включена через подтверждение в Telegram';
            const securityText = await page.locator('main').innerText();
            if (!securityText.includes(telegramStatus)) {
              throw new Error('Super-admin security page did not distinguish Telegram login verification from TOTP status');
            }
          }
          if (route === '/analytics') {
            const labels = locale.startsWith('uz')
              ? { custom: 'Ixtiyoriy', week: '7 kun' }
              : locale.startsWith('en') ? { custom: 'Custom', week: '7 days' } : { custom: 'Произвольный', week: '7 дней' };
            const periodButtons = page.getByRole('main').getByRole('button').filter({ hasText: /^(7|30|90) / });
            const periodRadii = await periodButtons.evaluateAll((buttons) => buttons.map((button) => getComputedStyle(button).borderRadius));
            if (periodRadii.some((radius) => radius !== '0px')) throw new Error(`Analytics period buttons do not use the shared sharp-corner radius: ${periodRadii.join(', ')}`);
            await page.getByRole('button', { name: labels.custom, exact: true }).click();
            if (await page.locator('main input[type="date"]').count() !== 2) throw new Error('Custom analytics period did not reveal both date inputs');
            await page.getByRole('button', { name: labels.week, exact: true }).click();
            if (await page.locator('main input[type="date"]').count() !== 0) throw new Error('Selecting a preset analytics period did not hide the custom date inputs');
          }
          const geometry = await page.evaluate(() => {
            const bounds = (element) => {
              if (!element) return null;
              const rect = element.getBoundingClientRect();
              return { left: rect.left, right: rect.right, width: rect.width, scrollWidth: element.scrollWidth, clientWidth: element.clientWidth };
            };
            const visible = (element) => {
              const style = getComputedStyle(element);
              return element.getClientRects().length > 0 && style.display !== 'none' && style.visibility !== 'hidden';
            };
            const controls = [...document.querySelectorAll('main input, main textarea, main select, main button, main a[href], main [role="button"], main [role="combobox"]')]
              .filter(visible)
              .map((element) => {
                const rect = element.getBoundingClientRect();
                return { tag: element.tagName.toLowerCase(), label: (element.getAttribute('aria-label') || element.innerText || element.getAttribute('placeholder') || '').trim().slice(0, 80), left: rect.left, right: rect.right, width: rect.width, height: rect.height };
              })
              .filter((control) => control.width > 0 && control.height > 0);
            return {
              documentWidth: document.documentElement.scrollWidth,
              viewportWidth: innerWidth,
              layoutBounds: {
                body: bounds(document.body),
                shell: bounds(document.querySelector('.lomfini-admin-shell')),
                main: bounds(document.querySelector('main.admin-scroll')),
                frame: bounds(document.querySelector('.admin-page-frame')),
              },
              controls,
              outsideViewport: controls.filter((control) => control.left < -1 || control.right > innerWidth + 1),
              mainTextLength: document.querySelector('main')?.innerText.trim().length ?? 0,
            };
          });
          checkedStates++;
          checkedControls += geometry.controls.length;
          if (geometry.documentWidth > geometry.viewportWidth) failures.push({ locale, viewport: viewport.name, route, issue: `document overflow ${geometry.documentWidth} > ${geometry.viewportWidth}` });
          if (geometry.outsideViewport.length) failures.push({ locale, viewport: viewport.name, route, issue: 'interactive control extends beyond viewport', layoutBounds: geometry.layoutBounds, controls: geometry.outsideViewport.slice(0, 4) });
          if (pageErrors.length > beforePageErrors) failures.push({ locale, viewport: viewport.name, route, issue: 'browser exception', errors: pageErrors.slice(beforePageErrors) });
        } catch (error) {
          const fileRoute = route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';
          const screenshot = `${screenshotDir}/${locale}-${viewport.name}-${fileRoute}.png`;
          const diagnostics = await page.evaluate(() => ({
            url: location.href,
            title: document.title,
            rootText: document.querySelector('#root')?.innerText.slice(0, 500) ?? '',
            staticLoaderPresent: Boolean(document.querySelector('#static-loader')),
            mainCount: document.querySelectorAll('main').length,
            technicalDetails: document.querySelector('details')?.textContent ?? '',
          })).catch(() => null);
          await page.locator('details summary').click({ timeout: 500 }).catch(() => {});
          await page.screenshot({ path: screenshot, fullPage: true }).catch(() => {});
          failures.push({ locale, viewport: viewport.name, route, issue: String(error), diagnostics, pageErrors: pageErrors.slice(beforePageErrors), consoleErrors: consoleErrors.slice(beforeConsoleErrors), screenshot });
        }
      }
      console.log(`Scanned ${locale}/${viewport.name}: ${checkedStates}/${routes.length * locales.length * viewports.length} route states`);
    }
    await page.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({ routes: routes.length, locales: locales.length, viewports: viewports.map(({ name }) => name), checkedStates, checkedControls, failures }, null, 2));
if (failures.length) process.exitCode = 1;
