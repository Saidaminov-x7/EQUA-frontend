import { chromium, expect } from '@playwright/test';
import fs from 'node:fs/promises';

const origin = process.env.LOMFINI_ADMIN_E2E_ORIGIN || 'http://127.0.0.1:5178';
const routes = [
  '/login', '/', '/products/new', '/products/edit/fixture', '/products', '/categories', '/imports', '/orders', '/reviews', '/finance',
  '/commerce/promo-codes', '/media', '/users', '/users/fixture', '/audit-log', '/knowledge', '/visual-search/audit', '/notifications',
  '/analytics', '/error-logs', '/profile', '/settings/general', '/settings/announcements', '/settings/devices', '/settings/staff',
  '/system/health', '/system/security', '/system/integrations',
];
const selectedRoutes = process.env.LOMFINI_ADMIN_E2E_ROUTE
  ? routes.filter(route => route === process.env.LOMFINI_ADMIN_E2E_ROUTE)
  : routes;

async function assertMenuFits(menu, viewport, description) {
  const box = await menu.boundingBox();
  expect(box, `${description} has a bounding box`).not.toBeNull();
  expect(box.x, `${description} left edge`).toBeGreaterThanOrEqual(0);
  expect(box.y, `${description} top edge`).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, `${description} right edge`).toBeLessThanOrEqual(viewport.width + 1);
  expect(box.y + box.height, `${description} bottom edge`).toBeLessThanOrEqual(viewport.height + 1);
  return box;
}

async function run() {
  await fs.mkdir('artifacts/component-interactions', { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const issues = [];
  const coverage = [];
  const responsiveThemeChecks = [];
  const browserErrors = [];
  const networkResponses = [];
  page.on('response', response => {
    const url = response.url();
    if (url.includes('/api/backend/')) networkResponses.push({ method: response.request().method(), url: new URL(url).pathname, status: response.status() });
  });
  page.on('pageerror', error => browserErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });
  await page.route('**/api/backend/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'fixture' } });
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'fixture', role: 'ADMIN', adminRole: 'SUPER_ADMIN', name: 'QA Fixture' } });
    if (path.endsWith('/api/v1/admin/categories')) return route.fulfill({ status: 200, json: [] });
    if (path.endsWith('/api/v1/admin/products')) return route.fulfill({ status: 200, json: { items: [], total: 0, page: 1, limit: 15, totalPages: 1 } });
    if (path.endsWith('/api/v1/admin/orders')) return route.fulfill({ status: 200, json: [] });
    if (path.endsWith('/api/v1/admin/reviews')) return route.fulfill({ status: 200, json: { items: [], pagination: { page: 1, pages: 1, total: 0 } } });
    if (path.endsWith('/api/v1/admin/dashboard')) return route.fulfill({ status: 200, json: {
      products: { published: 0, pendingReview: 0, rejected: 0 },
      orders: { total: 0 },
      users: { total: 0 },
      finance: { revenue: 0, netProfit: 0, expenses: 0 },
    } });
    if (path.endsWith('/admin/staff')) return route.fulfill({ status: 200, json: [] });
    if (path.endsWith('/admin/system/health')) return route.fulfill({ status: 200, json: {
      status: 'HEALTHY', uptimeSeconds: 60,
      backend: { status: 'UP', latencyMs: 1 }, database: { status: 'UP', latencyMs: 1 }, redis: { status: 'UP', latencyMs: 1 },
      memory: { rssMb: 1, heapUsedMb: 1, heapTotalMb: 2, heapUsagePercent: 50 }, nodeVersion: 'fixture', timestamp: new Date().toISOString(),
    } });
    if (path.endsWith('/api/v1/admin/integration-diagnostics')) return route.fulfill({ status: 200, json: [] });
    if (/\/admin\/users\/fixture$/.test(path)) return route.fulfill({ status: 200, json: {
      id: 'fixture', name: 'Fixture User', email: 'fixture@example.test', phone: '', role: 'USER', verified: true,
      isBlocked: false, blockedAt: null, blockedReason: null, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z',
      lastLoginAt: null, avatar: null,
    } });
    if (/\/admin\/users\/fixture\/activity$/.test(path)) return route.fulfill({ status: 200, json: { items: [], total: 0, page: 1, limit: 20, totalPages: 1 } });
    if (/\/admin\/users\/fixture\/(ai-sessions)$/.test(path)) return route.fulfill({ status: 200, json: { aiSessions: [] } });
    if (/\/admin\/users\/fixture\/(sessions)$/.test(path)) return route.fulfill({ status: 200, json: [] });
    if (path.endsWith('/admin/audit-logs')) return route.fulfill({ status: 200, json: [] });
    return route.fulfill({ status: 200, json: { items: [], data: [], total: 0, page: 1, limit: 20, totalPages: 1, meta: { total: 0, page: 1, limit: 20, totalPages: 1 } } });
  });
  await page.addInitScript(() => {
    const requestedTheme = window.__lomfiniQaTheme;
    if (requestedTheme) localStorage.setItem('lomfini-admin-theme', requestedTheme);
  });

  for (const route of selectedRoutes) {
    const routeCoverage = { route, selects: 0, dropdowns: 0 };
    try {
      await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded' });
      // The static brand loader deliberately stays above the app during its 2.2s reveal.
      // Wait for it to detach before checking auth, page state, or clicking controls.
      await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 10000 });
      await page.locator('main').first().waitFor({ state: 'visible', timeout: 5000 });
      await page.waitForFunction(() => (document.querySelector('main')?.innerText.trim().length ?? 0) >= 20, null, { timeout: 8000 });
      await page.waitForTimeout(250);
      routeCoverage.finalUrl = new URL(page.url()).pathname;
      routeCoverage.mainText = (await page.locator('main').first().innerText().catch(() => '')).slice(0, 240);
      if (route !== '/login' && routeCoverage.finalUrl === '/login') {
        throw new Error(`Protected route redirected to login. Auth/network: ${JSON.stringify(networkResponses.slice(-6))}`);
      }
      const routeError = page.getByText('При отображении раздела произошла ошибка', { exact: false });
      if (await routeError.isVisible().catch(() => false)) throw new Error('The route rendered its error boundary. Route interactions were not testable with the current fixture response.');
      const selects = page.locator('main [aria-haspopup="listbox"]');
      const selectCount = await selects.count();
      for (let index = 0; index < selectCount; index++) {
        const trigger = selects.nth(index);
        if (!(await trigger.isVisible()) || await trigger.isDisabled()) continue;
        await trigger.scrollIntoViewIfNeeded();
        await trigger.click();
        const menu = page.locator('[role="listbox"]:visible').last();
        await expect(menu, `${route} select ${index} opens`).toBeVisible();
        const box = await assertMenuFits(menu, page.viewportSize(), `${route} select ${index}`);
        routeCoverage.selects++;

        await page.mouse.click(4, 4);
        await expect(page.locator('[role="listbox"]:visible'), `${route} select ${index} closes outside`).toHaveCount(0);
        await trigger.click();
        await expect(page.locator('[role="listbox"]:visible')).toHaveCount(1);
        await trigger.click();
        await expect(page.locator('[role="listbox"]:visible'), `${route} select ${index} toggles closed`).toHaveCount(0);
        await trigger.click();
        await expect(page.locator('[role="listbox"]:visible')).toHaveCount(1);
        await page.keyboard.press('Escape');
        await expect(page.locator('[role="listbox"]:visible'), `${route} select ${index} closes on Escape`).toHaveCount(0);
        coverage.push({ route, component: 'Select', index, box });
      }

      const dropdowns = page.locator('[aria-haspopup="menu"]');
      const dropdownCount = await dropdowns.count();
      for (let index = 0; index < dropdownCount; index++) {
        const trigger = dropdowns.nth(index);
        if (!(await trigger.isVisible()) || await trigger.isDisabled()) continue;
        await trigger.scrollIntoViewIfNeeded();
        await trigger.click();
        const menu = page.locator('[role="menu"]:visible').last();
        await expect(menu, `${route} dropdown ${index} opens`).toBeVisible();
        const box = await assertMenuFits(menu, page.viewportSize(), `${route} dropdown ${index}`);
        routeCoverage.dropdowns++;

        await page.mouse.click(4, 4);
        await expect(page.locator('[role="menu"]:visible'), `${route} dropdown ${index} closes outside`).toHaveCount(0);
        await trigger.click();
        await expect(page.locator('[role="menu"]:visible')).toHaveCount(1);
        await trigger.click();
        await expect(page.locator('[role="menu"]:visible'), `${route} dropdown ${index} toggles closed`).toHaveCount(0);
        await trigger.click();
        await expect(page.locator('[role="menu"]:visible')).toHaveCount(1);
        await page.keyboard.press('Escape');
        await expect(page.locator('[role="menu"]:visible'), `${route} dropdown ${index} closes on Escape`).toHaveCount(0);
        coverage.push({ route, component: 'Dropdown', index, box });
      }
      routeCoverage.status = routeCoverage.selects + routeCoverage.dropdowns > 0 ? 'PASS' : 'NOT_TESTED';
    } catch (error) {
      routeCoverage.status = 'FAIL';
      routeCoverage.error = String(error);
      issues.push(routeCoverage);
      const file = `${route.replaceAll('/', '_').replace(/^_/, '') || 'home'}-failure.png`;
      await page.screenshot({ path: `artifacts/component-interactions/${file}`, fullPage: true }).catch(() => {});
    }
    coverage.push(routeCoverage);
  }

  // Exercise the shared controls in both themes and at phone/desktop widths.
  // Keep this focused to routes that actually render these primitives.
  for (const theme of ['light', 'dark']) {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
      for (const sample of [
        { route: '/login', selector: '[aria-haspopup="menu"]', menu: '[role="menu"]' },
        { route: '/products', selector: 'main [aria-haspopup="listbox"]', menu: '[role="listbox"]' },
      ]) {
        try {
          await page.setViewportSize(viewport);
          await page.evaluate(themeName => { window.__lomfiniQaTheme = themeName; }, theme);
          await page.goto(`${origin}${sample.route}`, { waitUntil: 'domcontentloaded' });
          await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 10000 });
          await page.waitForFunction(() => (document.querySelector('main')?.innerText.trim().length ?? 0) >= 20, null, { timeout: 8000 });
          const trigger = page.locator(sample.selector).first();
          await expect(trigger, `${sample.route} control visible at ${viewport.width}px ${theme}`).toBeVisible();
          await trigger.click();
          const menu = page.locator(`${sample.menu}:visible`).last();
          await expect(menu, `${sample.route} opens at ${viewport.width}px ${theme}`).toBeVisible();
          const box = await assertMenuFits(menu, viewport, `${sample.route} ${viewport.width}px ${theme}`);
          await page.keyboard.press('Escape');
          await expect(page.locator(`${sample.menu}:visible`)).toHaveCount(0);
          responsiveThemeChecks.push({ route: sample.route, theme, viewport, box, status: 'PASS' });
        } catch (error) {
          responsiveThemeChecks.push({ route: sample.route, theme, viewport, status: 'FAIL', error: String(error) });
          const file = `responsive-${sample.route.replaceAll('/', '_') || 'home'}-${theme}-${viewport.width}-failure.png`;
          await page.screenshot({ path: `artifacts/component-interactions/${file}`, fullPage: true }).catch(() => {});
          issues.push({ route: sample.route, component: 'responsive-theme', theme, viewport, status: 'FAIL', error: String(error) });
        }
      }
    }
  }

  // Force the final catalog filter near the bottom edge; its Select menu must flip above the trigger.
  try {
    const viewport = { width: 375, height: 480 };
    await page.setViewportSize(viewport);
    await page.evaluate(themeName => { window.__lomfiniQaTheme = themeName; }, 'light');
    await page.goto(`${origin}/products`, { waitUntil: 'domcontentloaded' });
    await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 10000 });
    await page.waitForFunction(() => (document.querySelector('main')?.innerText.trim().length ?? 0) >= 20, null, { timeout: 8000 });
    const trigger = page.locator('main [aria-haspopup="listbox"]').last();
    await trigger.evaluate(element => {
      const main = element.closest('main');
      if (!main) return;
      const triggerRect = element.getBoundingClientRect();
      const mainRect = main.getBoundingClientRect();
      main.scrollTop += triggerRect.bottom - mainRect.bottom + 24;
    });
    await trigger.click();
    const menu = page.locator('[role="listbox"]:visible').last();
    await expect(menu, 'bottom-edge catalog Select opens').toBeVisible();
    const [triggerBox, menuBox] = await Promise.all([trigger.boundingBox(), assertMenuFits(menu, viewport, 'bottom-edge catalog Select')]);
    expect(menuBox.y + menuBox.height, 'bottom-edge menu flips above the trigger').toBeLessThanOrEqual(triggerBox.y + 1);
    responsiveThemeChecks.push({ route: '/products', theme: 'light', viewport, status: 'PASS', flippedAbove: true, triggerBox, box: menuBox });
  } catch (error) {
    responsiveThemeChecks.push({ route: '/products', theme: 'light', viewport: { width: 375, height: 480 }, status: 'FAIL', error: String(error) });
    await page.screenshot({ path: 'artifacts/component-interactions/bottom-edge-select-failure.png', fullPage: true }).catch(() => {});
    issues.push({ route: '/products', component: 'bottom-edge-select', status: 'FAIL', error: String(error) });
  }

  // ProductFormModal's content-language Dropdown is rendered in its page presentation on /products/new.
  // Use a short phone viewport so the modal header trigger has less room below than above.
  try {
    const viewport = { width: 375, height: 320 };
    await page.setViewportSize(viewport);
    await page.evaluate(themeName => { window.__lomfiniQaTheme = themeName; }, 'light');
    await page.goto(`${origin}/products/new`, { waitUntil: 'domcontentloaded' });
    await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 10000 });
    await page.waitForFunction(() => (document.querySelector('main')?.innerText.trim().length ?? 0) >= 20, null, { timeout: 8000 });
    const trigger = page.locator('main [aria-haspopup="menu"]').first();
    await expect(trigger, 'ProductFormModal language Dropdown exists').toBeVisible();
    const triggerBox = await trigger.boundingBox();
    expect(triggerBox, 'ProductFormModal language trigger has bounds').not.toBeNull();
    expect(triggerBox.y + triggerBox.height, 'ProductFormModal trigger is near bottom edge').toBeGreaterThan(viewport.height / 2);
    await trigger.click();
    const menu = page.locator('[role="menu"]:visible').last();
    await expect(menu, 'ProductFormModal language menu opens').toBeVisible();
    const menuBox = await assertMenuFits(menu, viewport, 'ProductFormModal language Dropdown at 375px bottom edge');
    expect(menuBox.y + menuBox.height, 'ProductFormModal language menu flips above its trigger').toBeLessThanOrEqual(triggerBox.y + 1);
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="menu"]:visible')).toHaveCount(0);
    responsiveThemeChecks.push({ route: '/products/new', component: 'ProductFormModal Dropdown', theme: 'light', viewport, status: 'PASS', flippedAbove: true, triggerBox, box: menuBox });
  } catch (error) {
    responsiveThemeChecks.push({ route: '/products/new', component: 'ProductFormModal Dropdown', theme: 'light', viewport: { width: 375, height: 320 }, status: 'FAIL', error: String(error) });
    await page.screenshot({ path: 'artifacts/component-interactions/product-form-modal-dropdown-failure.png', fullPage: true }).catch(() => {});
    issues.push({ route: '/products/new', component: 'ProductFormModal Dropdown', status: 'FAIL', error: String(error) });
  }

  await browser.close();
  const report = { origin, routes: routes.length, selectedRoutes, routeCoverage: coverage.filter(item => item.component === undefined), interactionChecks: coverage.filter(item => item.component), responsiveThemeChecks, issues, browserErrors, networkResponses };
  await fs.writeFile('artifacts/component-interactions/report.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ routes: routes.length, checkedRoutes: report.routeCoverage.filter(item => item.status === 'PASS').length, selects: report.interactionChecks.filter(item => item.component === 'Select').length, dropdowns: report.interactionChecks.filter(item => item.component === 'Dropdown').length, issues }, null, 2));
  if (issues.length) process.exitCode = 1;
}

run().catch(error => { console.error(error); process.exitCode = 1; });
