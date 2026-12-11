import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const origin = process.env.LOMFINI_ADMIN_E2E_ORIGIN || 'http://127.0.0.1:5178';
const locales = ['ru', 'uz', 'en'];
const dictionaries = Object.fromEntries(await Promise.all(locales.map(async (locale) => [
  locale,
  JSON.parse(await readFile(new URL(`../src/messages/${locale}.json`, import.meta.url), 'utf8')),
])));
const browser = await chromium.launch({ headless: true });

try {
  for (const locale of locales) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const dictionary = dictionaries[locale].users;
    const userListRequests = [];
    await page.addInitScript((language) => localStorage.setItem('i18nextLng', language), locale);
    await page.route('**/api/backend/**', async (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname.replace('/api/backend', '');
      if (path === '/auth/refresh') return route.fulfill({ json: { accessToken: 'qa-fixture' } });
      if (path === '/auth/me') return route.fulfill({ json: { id: 'qa-admin', name: 'QA Fixture', role: 'ADMIN', adminRole: 'SUPER_ADMIN' } });
      if (path === '/admin/users' && request.method() !== 'GET') userListRequests.push(request.method());
      if (path === '/admin/users') return route.fulfill({ json: { items: [], total: 0, page: 1, limit: 15, totalPages: 0 } });
      return route.fulfill({ json: [] });
    });

    await page.goto(`${origin}/users`, { waitUntil: 'domcontentloaded' });
    await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 15000 });
    await page.getByLabel(dictionary.searchPlaceholder).waitFor({ state: 'visible' });

    const measure = () => page.evaluate(({ searchText, roleText, sortText }) => {
      const findLabel = (text) => [...document.querySelectorAll('main label')]
        .find((label) => label.textContent?.trim() === text);
      const controls = [searchText, roleText, sortText].map((text) => {
        const label = findLabel(text);
        const root = label?.parentElement;
        const control = root?.querySelector('input:not([type="hidden"]),button[aria-haspopup="listbox"]');
        if (!label || !root || !control) return null;
        const l = label.getBoundingClientRect();
        const c = control.getBoundingClientRect();
        return { labelTop: l.top, controlTop: c.top, controlBottom: c.bottom, controlLeft: c.left, controlRight: c.right, controlWidth: c.width, controlHeight: c.height };
      });
      const shell = findLabel(searchText)?.parentElement?.parentElement;
      const bounds = shell?.getBoundingClientRect();
      return {
        controls,
        shell: bounds ? { left: bounds.left, right: bounds.right } : null,
        viewportWidth: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
      };
    }, { searchText: dictionary.searchPlaceholder, roleText: dictionary.role, sortText: dictionary.sortLabel });

    const desktop = await measure();
    if (desktop.controls.some((control) => !control)) throw new Error(`${locale}: filter label or control is missing`);
    if (desktop.documentWidth > desktop.viewportWidth) throw new Error(`${locale}: desktop horizontal overflow`);
    const desktopLabelTops = desktop.controls.map((control) => control.labelTop);
    const desktopControlTops = desktop.controls.map((control) => control.controlTop);
    if (Math.max(...desktopLabelTops) - Math.min(...desktopLabelTops) > 2) throw new Error(`${locale}: desktop filter labels are vertically misaligned`);
    if (Math.max(...desktopControlTops) - Math.min(...desktopControlTops) > 2) throw new Error(`${locale}: desktop filter controls are vertically misaligned`);
    if (desktop.controls.some((control) => Math.abs(control.controlHeight - 44) > 1)) throw new Error(`${locale}: desktop filter controls do not share a 44px height`);

    await page.setViewportSize({ width: 375, height: 812 });
    const mobile = await measure();
    if (mobile.documentWidth > mobile.viewportWidth) throw new Error(`${locale}: mobile horizontal overflow`);
    if (mobile.controls.some((control) => !control || control.controlLeft < mobile.shell.left || control.controlRight > mobile.shell.right)) {
      throw new Error(`${locale}: mobile filter control extends beyond its card`);
    }

    await page.getByRole('button', { name: dictionary.role }).click();
    await page.getByRole('option', { name: new RegExp(dictionary.buyers) }).click();
    await page.waitForURL(/role=USER/);
    if (userListRequests.length) throw new Error(`${locale}: a filter action sent a non-GET users request`);
    console.log(`PASS ${locale}: aligned desktop filters, bounded mobile filters, and role selection`);
    await page.close();
  }
} finally {
  await browser.close();
}
