// Audits visible button hover/focus styling across admin routes without activating actions.
import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';

const origin = process.env.LOMFINI_ADMIN_E2E_ORIGIN || 'http://127.0.0.1:5173';
const allRoutes = [
  '/', '/login', '/products/new', '/products/edit/fixture', '/products', '/categories', '/imports', '/orders', '/reviews', '/finance',
  '/commerce/promo-codes', '/media', '/users', '/users/fixture', '/audit-log', '/knowledge', '/visual-search/audit', '/notifications',
  '/analytics', '/error-logs', '/profile', '/settings', '/settings/general', '/settings/announcements', '/settings/devices', '/settings/staff',
  '/system/health', '/system/security', '/system/integrations', '/not-found-audit',
];
const routeFilter = process.env.LOMFINI_ADMIN_E2E_ROUTE?.split(',').map(route => route.trim());
const routes = routeFilter?.length
  ? allRoutes.filter(route => routeFilter.includes(route))
  : allRoutes;

async function main() {
  await fs.mkdir('artifacts/button-states-audit', { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const results = [];
  const browserErrors = [];
  page.on('pageerror', error => browserErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') browserErrors.push(message.text()); });
  await page.route('**/api/backend/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'qa-fixture' } });
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'qa-admin', name: 'QA Fixture', role: 'ADMIN', adminRole: 'SUPER_ADMIN' } });
    if (path.endsWith('/dashboard')) return route.fulfill({ json: { products: { published: 0, pendingReview: 0, rejected: 0 }, orders: { total: 0 }, users: { total: 0 }, finance: { revenue: 0, netProfit: 0, expenses: 0 } } });
    if (path.endsWith('/system/health')) return route.fulfill({ json: { status: 'HEALTHY', uptimeSeconds: 60, backend: { status: 'UP', latencyMs: 1 }, database: { status: 'UP', latencyMs: 1 }, redis: { status: 'UP', latencyMs: 1 }, memory: { rssMb: 1, heapUsedMb: 1, heapTotalMb: 2, heapUsagePercent: 50 }, nodeVersion: 'fixture', timestamp: new Date().toISOString() } });
    if (path.endsWith('/admin/security/policies/versions')) return route.fulfill({ json: { items: [], page: 1, limit: 50, total: 0 } });
    if (path.endsWith('/admin/security/policies')) return route.fulfill({ json: { revision: 1, config: { adaptiveRateLimitEnabled: true, publicCrawlerDiscoveryEnabled: false }, updatedAt: new Date().toISOString(), updatedById: null, scope: 'versioned_security_policy_registry', runtimeNote: 'QA fixture' } });
    if (path.endsWith('/categories') || path.endsWith('/orders') || path.endsWith('/staff') || path.endsWith('/integration-diagnostics') || path.endsWith('/sessions')) return route.fulfill({ json: [] });
    if (path.endsWith('/products')) return route.fulfill({ json: { items: [], pagination: { page: 1, limit: 15, total: 0, pages: 0 } } });
    if (path.endsWith('/reviews')) return route.fulfill({ json: { items: [], pagination: { page: 1, pages: 1, total: 0 } } });
    if (path.endsWith('/audit-logs')) return route.fulfill({ json: [] });
    if (path.endsWith('/activity')) return route.fulfill({ json: { items: [], total: 0, page: 1, limit: 20, totalPages: 0 } });
    if (path.endsWith('/ai-sessions')) return route.fulfill({ json: { aiSessions: [] } });
    if (/\/admin\/users\/fixture$/.test(path)) return route.fulfill({ json: { id: 'fixture', name: 'QA Fixture', email: 'qa@example.test', phone: '', role: 'USER', verified: true, isBlocked: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } });
    return route.fulfill({ json: { items: [], data: [], total: 0, page: 1, limit: 20, totalPages: 0, meta: { total: 0, page: 1, limit: 20, totalPages: 0 } } });
  });

  for (const route of routes) {
    const item = { route, status: 'NOT_TESTED', visibleButtons: 0, hover: { passed: 0, failed: 0, notTested: 0 }, focus: { passed: 0, failed: 0, notTested: 0, focusVisible: 0 }, disabled: { observed: 0, notTested: 0, simulated: 0, visualChange: 0, unchanged: 0 }, buttonMeasurements: [], issues: [] };
    try {
      await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 12000 });
      await page.locator('main').first().waitFor({ state: 'visible', timeout: 8000 });
      await page.waitForFunction(() => (document.querySelector('main')?.innerText.trim().length ?? 0) >= 20, null, { timeout: 8000 });
      const landed = new URL(page.url()).pathname;
      if (route !== '/login' && landed === '/login') throw new Error('Protected route redirected to login under auth fixtures');
      const buttons = page.locator('main button:visible, header button:visible, aside button:visible, [role="dialog"] button:visible');
      item.visibleButtons = await buttons.count();
      for (let i = 0; i < item.visibleButtons; i++) {
        const button = buttons.nth(i);
        await button.scrollIntoViewIfNeeded();
        const label = await button.evaluate(el => (el.getAttribute('aria-label') || el.innerText || el.title || '').trim().slice(0, 80));
        const isDisabled = await button.isDisabled();
        if (isDisabled) item.disabled.observed++;
        const style = () => button.evaluate(el => {
          const s = getComputedStyle(el);
          return { signature: [s.backgroundColor, s.color, s.borderColor, s.boxShadow, s.outlineStyle, s.outlineWidth, s.opacity, s.transform, s.filter, s.webkitFilter].join('|'), details: { backgroundColor:s.backgroundColor, color:s.color, borderColor:s.borderColor, boxShadow:s.boxShadow, outline:`${s.outlineStyle} ${s.outlineWidth}`, opacity:s.opacity, transform:s.transform, filter:s.filter, webkitFilter:s.webkitFilter, cursor:s.cursor, pointerEvents:s.pointerEvents } };
        });
        const before = await style();
        const className = await button.getAttribute('class');
        let disabledComparison;
        let enabledComparison;
        try {
          await button.evaluate(el => { el.disabled = false; });
          await page.waitForTimeout(20);
          enabledComparison = await style();
          await button.evaluate(el => { el.disabled = true; });
          await page.waitForTimeout(20);
          disabledComparison = await style();
          item.disabled.simulated++;
          if (enabledComparison.signature !== disabledComparison.signature) item.disabled.visualChange++;
          else {
            item.disabled.unchanged++;
            item.issues.push({ index:i, label, className, state:'disabled', reason:'computed visual signature unchanged after temporary DOM disabled=true', before:enabledComparison.details, after:disabledComparison.details });
          }
        } finally {
          await button.evaluate((el, originallyDisabled) => { el.disabled = originallyDisabled; }, isDisabled);
        }
        if (isDisabled) {
          item.hover.notTested++;
          item.focus.notTested++;
          item.buttonMeasurements.push({ index:i, label, className, disabled:true, default:before.details, enabledComparison:enabledComparison.details, simulatedDisabled:disabledComparison.details, hover:'NOT_TESTED', focus:'NOT_TESTED', disabledChanged:disabledComparison.signature!==enabledComparison.signature });
        } else {
          const box = await button.boundingBox();
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await page.waitForTimeout(200);
          const reallyHovered = await button.evaluate(el => el.matches(':hover'));
          const hovered = await style();
          if (reallyHovered && before.signature !== hovered.signature) item.hover.passed++;
          else { item.hover.failed++; item.issues.push({ index: i, label, className, state: 'hover', reason: !reallyHovered ? 'pointer did not reach button' : 'computed visual signature unchanged', before:before.details, after:hovered.details }); }
          await page.mouse.move(1, 1);
          const role = await button.getAttribute('role');
          if (role === 'tab') {
            const tablist = button.locator('xpath=ancestor::*[@role="tablist"][1]');
            const tabs = tablist.locator('[role="tab"]');
            const buttonIndex = await button.evaluate(element => {
              const list = element.closest('[role="tablist"]');
              return list ? Array.from(list.querySelectorAll('[role="tab"]')).indexOf(element) : -1;
            });
            const selectedIndex = await tabs.evaluateAll(elements => elements.findIndex(element => element.getAttribute('aria-selected') === 'true'));
            const tabCount = await tabs.count();
            if (buttonIndex >= 0 && selectedIndex >= 0 && tabCount > 0) {
              await tabs.nth(selectedIndex).focus();
              const steps = (buttonIndex - selectedIndex + tabCount) % tabCount;
              for (let step = 0; step < steps; step++) await page.keyboard.press('ArrowRight');
            }
          } else {
            await button.focus();
            await page.keyboard.press('Tab');
            await page.keyboard.press('Shift+Tab');
          }
          await page.waitForTimeout(50);
          const focusVisible = await button.evaluate(el => el.matches(':focus-visible'));
          const focused = await style();
          if (!focusVisible) item.focus.notTested++;
          else {
            item.focus.focusVisible++;
            if (before.signature !== focused.signature) item.focus.passed++;
            else { item.focus.failed++; item.issues.push({ index: i, label, className, state: 'focus-visible', reason: 'visual signature unchanged after keyboard focus', before:before.details, after:focused.details }); }
          }
          item.buttonMeasurements.push({ index:i, label, className, disabled:false, default:before.details, enabledComparison:enabledComparison.details, simulatedDisabled:disabledComparison.details, hover:hovered.details, focus:focused.details, hoverChanged:before.signature!==hovered.signature, focusVisible, focusChanged:focusVisible && before.signature!==focused.signature, disabledChanged:enabledComparison.signature!==disabledComparison.signature });
        }
        await button.evaluate(el => el.blur());
      }
      item.status = item.issues.length ? 'FAIL' : 'PASS';
      if (item.issues.length) await page.screenshot({ path: `artifacts/button-states-audit/${route.replaceAll('/', '_').replace(/^_/, '') || 'home'}-failed.png`, fullPage: true });
    } catch (error) {
      item.status = 'FAIL'; item.error = String(error);
      await page.screenshot({ path: `artifacts/button-states-audit/${route.replaceAll('/', '_').replace(/^_/, '') || 'home'}-error.png`, fullPage: true }).catch(() => {});
    }
    results.push(item);
    await fs.writeFile('artifacts/button-states-audit/report.json', JSON.stringify({ origin, routes: routes.length, results, browserErrors }, null, 2));
  }
  await browser.close();
  const summary = { origin, routes: routes.length, pass: results.filter(x => x.status === 'PASS').length, fail: results.filter(x => x.status === 'FAIL').length, buttons: results.reduce((n, x) => n + x.visibleButtons, 0), hoverPass: results.reduce((n, x) => n + x.hover.passed, 0), focusPass: results.reduce((n, x) => n + x.focus.passed, 0), focusVisible:results.reduce((n,x)=>n+x.focus.focusVisible,0), focusNotTested:results.reduce((n,x)=>n+x.focus.notTested,0), disabledObserved: results.reduce((n, x) => n + x.disabled.observed, 0), disabledNotTested: results.reduce((n, x) => n + x.disabled.notTested, 0), disabledSimulated:results.reduce((n,x)=>n+x.disabled.simulated,0), disabledVisualChange:results.reduce((n,x)=>n+x.disabled.visualChange,0), disabledUnchanged:results.reduce((n,x)=>n+x.disabled.unchanged,0), browserErrors };
  await fs.writeFile('artifacts/button-states-audit/summary.json', JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary, null, 2));
  if (summary.fail || browserErrors.length) process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
