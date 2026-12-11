import { chromium, expect } from '@playwright/test';
import fs from 'node:fs/promises';

const origin = process.env.LOMFINI_ADMIN_E2E_ORIGIN || 'http://127.0.0.1:5178';
const viewport = { width: 375, height: 320 };

async function run() {
  await fs.mkdir('artifacts/product-dialog-dropdown', { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport });
  const mutations = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/backend/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'fixture' } });
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'fixture-admin', role: 'ADMIN', adminRole: 'SUPER_ADMIN', name: 'QA' } });
    if (path.endsWith('/api/v1/admin/categories')) return route.fulfill({ json: [] });
    if (path.endsWith('/api/v1/admin/products')) return route.fulfill({ json: { items: [], pagination: { page: 1, limit: 15, total: 0, pages: 0 } } });
    if (route.request().method() !== 'GET') mutations.push({ method: route.request().method(), path });
    return route.fulfill({ status: 200, json: {} });
  });

  try {
    await page.goto(`${origin}/products/new`, { waitUntil: 'domcontentloaded' });
    await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 10000 });
    await page.locator('main h1').waitFor({ state: 'visible', timeout: 10000 });

    // ProductFormModal is rendered as a page by ProductsPage, not as role=dialog.
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const trigger = page.locator('main [aria-haspopup="menu"]').first();
    await expect(trigger, 'content locale trigger is visible').toBeVisible();
    await trigger.scrollIntoViewIfNeeded();
    const triggerBox = await trigger.boundingBox();
    expect(triggerBox).not.toBeNull();

    await trigger.click();
    const menu = page.locator('[role="menu"]:visible').last();
    await expect(menu, 'locale dropdown opens').toBeVisible();
    const menuBox = await menu.boundingBox();
    expect(menuBox).not.toBeNull();
    expect(menuBox.x).toBeGreaterThanOrEqual(0);
    expect(menuBox.y).toBeGreaterThanOrEqual(0);
    expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(menuBox.y + menuBox.height).toBeLessThanOrEqual(viewport.height + 1);
    expect(menuBox.y + menuBox.height).toBeLessThanOrEqual(triggerBox.y + 1);
    await page.screenshot({ path: 'artifacts/product-dialog-dropdown/menu-open-edge.png', fullPage: true });

    // Repeated trigger click toggles closed.
    await trigger.click();
    await expect(page.locator('[role="menu"]:visible')).toHaveCount(0);

    // Escape closes and returns focus to the trigger.
    await trigger.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="menu"]:visible')).toHaveCount(0);
    await expect(trigger).toBeFocused();

    // Pointer down on unrelated page content dismisses the portal menu without closing the form.
    await trigger.click();
    await expect(menu).toBeVisible();
    await page.locator('main h1').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('[role="menu"]:visible')).toHaveCount(0);
    await expect(page.locator('main h1')).toBeVisible();

    // Selecting another locale closes the menu and keeps the product form mounted.
    await trigger.click();
    await expect(menu).toBeVisible();
    await menu.getByRole('menuitemradio', { name: /English/i }).click();
    await expect(page.locator('[role="menu"]:visible')).toHaveCount(0);
    await expect(trigger).toContainText('EN');
    await expect(page.locator('main h1')).toBeVisible();

    await page.locator('main [role="group"]').first().getByRole('button').nth(3).click();
    const fixturePng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+nm0sAAAAASUVORK5CYII=', 'base64');
    await page.locator('main input[type="file"]').setInputFiles({ name: 'qa-photo.png', mimeType: 'image/png', buffer: fixturePng });
    const orientationGroup = page.locator('main [role="group"]').last();
    await expect(orientationGroup).toBeVisible();
    const orientationButtons = orientationGroup.getByRole('button');
    const radii = await orientationButtons.evaluateAll(buttons => buttons.map(button => getComputedStyle(button).borderRadius));
    expect(radii, 'photo orientation controls use the shared sharp-corner radius').toEqual(['0px', '0px', '0px']);
    await orientationButtons.nth(1).click();
    await expect(orientationButtons.nth(1)).toHaveAttribute('aria-pressed', 'true');

    expect(mutations, 'the QA flow must not submit or mutate product data').toEqual([]);
    expect(errors, 'browser runtime should stay error-free').toEqual([]);

    const report = {
      status: 'PASS', origin, viewport,
      presentation: 'page (confirmed from ProductsPage invocation; no dialog role exists)',
      checks: ['menu opens', 'viewport bounds', 'flips above edge trigger', 'repeated trigger closes', 'Escape closes and restores focus', 'outside click closes menu only', 'locale selection closes menu and updates trigger', 'photo orientation controls use shared sharp corners and remain interactive', 'no API mutations', 'no page errors'],
      triggerBox, menuBox, orientationButtonRadii: radii, mutations, errors,
    };
    await fs.writeFile('artifacts/product-dialog-dropdown/report.json', JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
