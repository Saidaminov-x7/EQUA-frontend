// Run with Playwright MCP browser_run_code_unsafe against an isolated Vite server on port 5178.
async page => {
  const origin = 'http://127.0.0.1:5178';
  const locales = ['ru', 'uz', 'en'];
  const headerWidths = [375, 640, 767, 768, 1023];
  const drawerWidths = [375, 768, 1023];

  await page.unrouteAll({ behavior: 'wait' });
  await page.route('**/api/backend/**', route => {
    const url = route.request().url();
    if (url.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'fixture' } });
    if (url.endsWith('/auth/me')) {
      return route.fulfill({ json: { id: 'fixture', role: 'ADMIN', adminRole: 'SUPER_ADMIN', name: 'Test' } });
    }
    return route.fulfill({ status: 503, json: { error: 'isolated fixture' } });
  });

  const checks = [];
  const failures = [];
  for (const locale of locales) {
    await page.goto(`${origin}/login`);
    await page.evaluate(value => localStorage.setItem('i18nextLng', value), locale);
    await page.reload({ waitUntil: 'domcontentloaded' });

    for (const width of headerWidths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}/settings/general`, { waitUntil: 'domcontentloaded' });
      await page.locator('.lomfini-admin-shell').waitFor({ state: 'visible' });
      await page.waitForFunction(() => document.querySelector('.lomfini-admin-topbar h1')?.textContent?.trim());
      const state = await page.evaluate(() => {
        const title = document.querySelector('.lomfini-admin-topbar h1');
        const logo = document.querySelector('.lomfini-admin-topbar img');
        return {
          width: innerWidth,
          titleVisible: !!title?.getClientRects().length,
          logoVisible: !!logo?.getClientRects().length,
          scrollWidth: document.documentElement.scrollWidth,
        };
      });
      if (state.titleVisible !== (width >= 768) || !state.logoVisible || state.scrollWidth > width) {
        failures.push(`${locale} header @${width}px: ${JSON.stringify(state)}`);
      }
      checks.push(`${locale} header @${width}px`);
    }

    for (const width of drawerWidths) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${origin}/settings/general`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-action-id="admin.sidebar.toggle-mobile-navigation"]').click();
      await page.waitForFunction(() => {
        const panel = document.querySelector('#admin-mobile-navigation aside.admin-sidebar');
        return panel && getComputedStyle(panel).translate === '0px';
      });
      await page.mouse.move(20, 200);
      const state = await page.evaluate(() => {
        const overlay = document.querySelector('.lomfini-admin-shell > button.fixed.inset-0');
        const panel = document.querySelector('#admin-mobile-navigation aside.admin-sidebar');
        if (!overlay || !panel) throw new Error('Expected the open drawer and its backdrop');
        const overlayRect = overlay.getBoundingClientRect();
        const panelRect = panel.getBoundingClientRect();
        const overlayStyle = getComputedStyle(overlay);
        const color = overlayStyle.backgroundColor.match(/rgba?\(([^)]+)\)/)?.[1]
          .split(/[,\s/]+/)
          .filter(Boolean)
          .map(Number);
        return {
          width: innerWidth,
          height: innerHeight,
          overlay: {
            left: overlayRect.left,
            top: overlayRect.top,
            right: overlayRect.right,
            bottom: overlayRect.bottom,
            backgroundAlpha: color?.length === 4 ? color[3] : 1,
            backdropFilter: overlayStyle.backdropFilter,
          },
          panel: {
            left: panelRect.left,
            top: panelRect.top,
            right: panelRect.right,
            bottom: panelRect.bottom,
            width: panelRect.width,
          },
          scrollWidth: document.documentElement.scrollWidth,
          bodyOverflow: getComputedStyle(document.body).overflow,
        };
      });
      const overlayCoversViewport = Math.abs(state.overlay.left) <= 1
        && Math.abs(state.overlay.top) <= 1
        && Math.abs(state.overlay.right - width) <= 1
        && Math.abs(state.overlay.bottom - state.height) <= 1;
      const panelFitsViewport = width >= 768
        ? state.panel.width <= 400
          && state.panel.left >= 14
          && width - state.panel.right >= 14
          && Math.abs(state.panel.top) <= 1
          && Math.abs(state.panel.bottom - state.height) <= 1
        : Math.abs(state.panel.left) <= 1
          && Math.abs(state.panel.width - width) <= 1
          && Math.abs(state.panel.top) <= 1
          && Math.abs(state.panel.bottom - state.height) <= 1;
      if (!overlayCoversViewport || state.overlay.backgroundAlpha >= 1 || !state.overlay.backdropFilter.includes('blur(')
        || !panelFitsViewport || state.scrollWidth > width || state.bodyOverflow !== 'hidden') {
        failures.push(`${locale} drawer @${width}px: ${JSON.stringify(state)}`);
      }
      checks.push(`${locale} drawer @${width}px`);

      if (width >= 768) {
        await page.locator('.lomfini-admin-shell > button.fixed.inset-0').click({ position: { x: 20, y: 200 } });
        if (await page.locator('#admin-mobile-navigation').getAttribute('data-open') !== 'false') {
          failures.push(`${locale} backdrop did not close the drawer @${width}px`);
        }
      } else {
        await page.locator('[data-action-id="admin.sidebar.close-mobile-navigation"]').click();
      }
      if (await page.evaluate(() => getComputedStyle(document.body).overflow) === 'hidden') {
        failures.push(`${locale} drawer left body scrolling locked @${width}px`);
      }
    }
  }

  if (failures.length) throw new Error(JSON.stringify({ checks: checks.length, failures }));
  return { checks: checks.length, locales, headerWidths, drawerWidths };
}
