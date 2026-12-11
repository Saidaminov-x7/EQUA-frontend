// Run via Playwright MCP against the isolated Vite fixture server at 127.0.0.1:5178.
// Checks tablist keyboard behavior at a narrow viewport in both supported themes.
async page => {
  const origin = 'http://127.0.0.1:5178';
  const themes = ['light', 'dark'];
  const result = [];

  await page.setViewportSize({ width: 375, height: 812 });
  await page.route('**/api/backend/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'fixture' } });
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'security-tabs-fixture', name: 'Security QA', role: 'ADMIN', adminRole: 'SUPER_ADMIN' } });
    return route.fulfill({ status: 503, json: { error: 'isolated security tabs fixture' } });
  });

  for (const theme of themes) {
    await page.addInitScript(value => {
      localStorage.setItem('lomfini-admin-theme', value);
      localStorage.setItem('i18nextLng', 'en');
    }, theme);
    await page.goto(`${origin}/system/security`, { waitUntil: 'domcontentloaded' });
    const tablist = page.getByRole('tablist');
    await tablist.waitFor({ state: 'visible', timeout: 10000 });
    const tabs = tablist.getByRole('tab');
    if (await tabs.count() !== 7) throw new Error(`${theme}: expected 7 security tabs`);

    const overview = tabs.nth(0);
    await overview.focus();
    if (await overview.getAttribute('tabindex') !== '0') throw new Error(`${theme}: active tab must be tabbable`);
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    const diagnostics = tabs.nth(6);
    if (await diagnostics.getAttribute('aria-selected') !== 'true') throw new Error(`${theme}: ArrowRight did not select diagnostics`);
    if (await diagnostics.getAttribute('tabindex') !== '0') throw new Error(`${theme}: selected diagnostics tab must be tabbable`);
    const geometry = await diagnostics.evaluate(tab => {
      const list = tab.parentElement;
      const rect = tab.getBoundingClientRect();
      const listRect = list.getBoundingClientRect();
      return { scrollLeft: list.scrollLeft, left: rect.left, right: rect.right, listLeft: listRect.left, listRight: listRect.right, focused: document.activeElement === tab };
    });
    if (!geometry.focused || geometry.scrollLeft <= 0 || geometry.left < geometry.listLeft - 1 || geometry.right > geometry.listRight + 1) {
      throw new Error(`${theme}: focused last tab not scrolled into view: ${JSON.stringify(geometry)}`);
    }
    await page.keyboard.press('End');
    if (await diagnostics.getAttribute('aria-selected') !== 'true') throw new Error(`${theme}: End did not keep focus on last tab`);
    await page.keyboard.press('Home');
    if (await overview.getAttribute('aria-selected') !== 'true' || await overview.getAttribute('tabindex') !== '0') throw new Error(`${theme}: Home did not select first tab`);
    const themeState = await page.locator('html').getAttribute('class');
    if ((theme === 'dark') !== (themeState ?? '').split(/\s+/).includes('dark')) throw new Error(`${theme}: theme was not applied: ${themeState}`);
    result.push({ theme, viewport: '375x812', tabs: await tabs.count(), diagnosticsScroll: geometry.scrollLeft, themeClass: themeState, keyboard: 'PASS' });
  }

  return result;
}
