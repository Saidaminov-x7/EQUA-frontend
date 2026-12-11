// Run with Playwright MCP browser_run_code_unsafe against an isolated Vite server on port 5178.
async page => {
  const origin = 'http://127.0.0.1:5178';
  const routes = [
    '/settings/general',
    '/',
    '/products/new',
    '/products/edit/fixture-product',
    '/products',
    '/categories',
    '/imports',
    '/orders',
    '/reviews',
    '/finance',
    '/commerce/promo-codes',
    '/media',
    '/users',
    '/users/fixture-user',
    '/audit-log',
    '/knowledge',
    '/visual-search/audit',
    '/notifications',
    '/analytics',
    '/error-logs',
    '/profile',
    '/settings',
    '/settings/announcements',
    '/settings/devices',
    '/settings/staff',
    '/system/health',
    '/system/security',
    '/system/integrations',
    '/not-found-audit',
  ];

  await page.unrouteAll({ behavior: 'wait' });
  await page.route('**/api/backend/**', route => {
    const url = route.request().url();
    if (url.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'fixture' } });
    if (url.endsWith('/auth/me')) {
      return route.fulfill({ json: { id: 'fixture', role: 'ADMIN', adminRole: 'SUPER_ADMIN', name: 'Test' } });
    }
    return route.fulfill({ status: 503, json: { error: 'isolated fixture' } });
  });

  const checked = [];
  for (const locale of ['ru', 'uz', 'en']) {
    await page.goto(`${origin}/login`);
    await page.evaluate(value => localStorage.setItem('i18nextLng', value), locale);
    await page.reload({ waitUntil: 'domcontentloaded' });

    for (const path of routes) {
      await page.setViewportSize({ width: 1920, height: 900 });
      await page.goto(`${origin}${path}`, { waitUntil: 'domcontentloaded' });
      await page.locator('.lomfini-admin-shell').waitFor({ state: 'visible' });
      await page.locator('.lomfini-admin-topbar h1').waitFor({ state: 'visible' });
      const bounds = await page.evaluate(() => {
        const title = document.querySelector('.lomfini-admin-topbar h1');
        const content = document.querySelector('.admin-page-frame');
        if (!title || !content) throw new Error('Expected shared header title and page content');
        return {
          titleLeft: title.getBoundingClientRect().left,
          contentLeft: content.getBoundingClientRect().left,
          titleText: title.textContent?.trim(),
        };
      });
      const delta = Math.abs(bounds.titleLeft - bounds.contentLeft);
      if (delta > 1) {
        throw new Error(`${locale} ${path}: header title is ${delta}px from content: ${JSON.stringify(bounds)}`);
      }
      checked.push(`${locale} ${path} @1920px`);
    }

    for (const width of [1024, 1440, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}/settings/general`, { waitUntil: 'domcontentloaded' });
      await page.locator('.lomfini-admin-topbar h1').waitFor({ state: 'visible' });
      const bounds = await page.evaluate(() => {
        const title = document.querySelector('.lomfini-admin-topbar h1');
        const content = document.querySelector('.admin-page-frame');
        if (!title || !content) throw new Error('Expected shared header title and page content');
        return { titleLeft: title.getBoundingClientRect().left, contentLeft: content.getBoundingClientRect().left };
      });
      const delta = Math.abs(bounds.titleLeft - bounds.contentLeft);
      if (delta > 1) {
        throw new Error(`${locale} /settings/general @${width}px: header title is ${delta}px from content: ${JSON.stringify(bounds)}`);
      }
      checked.push(`${locale} /settings/general @${width}px`);
    }
  }

  return { checked: checked.length, routes: routes.length, locales: ['ru', 'uz', 'en'] };
}
