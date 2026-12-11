import { chromium } from '@playwright/test';

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1 });
await context.route('**/api/backend/**', async route => {
  const path = new URL(route.request().url()).pathname;
  if (path.endsWith('/auth/csrf')) return route.fulfill({ json: { csrfToken: 'fixture' } });
  if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'fixture-token' } });
  if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'visual-user', name: 'Alex', email: 'alex@example.invalid', role: 'ADMIN', adminRole: 'SUPER_ADMIN' } });
  if (path.endsWith('/analytics/overview')) return route.fulfill({ json: { metrics: { activeGoals: 12, openTasks: 18, completedTasks: 48, activeHabits: 4, focusSecondsToday: 2400, focusSecondsWeek: 64800 }, productivity: { totalFocusSeconds: 64800, weekDeltaPercent: 12, dailyFocus: [1, 4, 3, 5, 2, 4, 1].map((hours, index) => ({ date: `2026-12-${String(index + 2).padStart(2, '0')}`, seconds: hours * 3600 })) }, balance: { workSeconds: 46800, lifeSeconds: 25200, totalSeconds: 72000 }, reminders: [] } });
  if (/\/(goals|tasks|projects|habits|ideas|calendar)$/.test(path)) return route.fulfill({ json: { items: [], total: 0 } });
  return route.fulfill({ json: {} });
});
const page = await context.newPage();
for (const path of ['/', '/goals', '/tasks', '/habits', '/analytics', '/settings/general', '/users']) {
  await page.goto(`http://127.0.0.1:4173${path}`);
  await page.waitForTimeout(900);
  const name = path === '/' ? 'overview' : path.slice(1).replaceAll('/', '-');
  await page.screenshot({ path: `artifacts/equa-${name}.png`, fullPage: true });
  console.log(path, await page.title(), page.url());
}
await browser.close();

