// Run via Playwright MCP against the isolated local Vite server.
async page => {
  const origin = 'http://127.0.0.1:5178';
  let mutationCount = 0;
  await page.unrouteAll({ behavior: 'wait' });
  await page.route('**/api/backend/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'fixture' } });
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'fixture', role: 'ADMIN', adminRole: 'SUPER_ADMIN', name: 'Test' } });
    if (route.request().method() !== 'GET') mutationCount++;
    return route.fulfill({ status: 503, json: { error: 'isolated fixture' } });
  });
  const results = [];
  const nextLabels = { ru: 'Далее', uz: 'Keyingi', en: 'Next' };
  for (const locale of ['ru', 'uz', 'en']) for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}/products/new`);
    await page.evaluate(value => localStorage.setItem('i18nextLng', value), locale);
    await page.reload();
    const group = page.locator('main [role="group"]').first();
    await group.waitFor();
    if (await group.locator('button').count() !== 6) throw new Error(`Step count: ${locale} ${width}`);

    const selectors = page.locator('main button[aria-haspopup="listbox"]');
    if (await selectors.count() < 2) throw new Error(`Country/category controls missing: ${locale} ${width}`);
    for (const index of [0, 1]) {
      const trigger = selectors.nth(index);
      await trigger.click();
      if (await trigger.getAttribute('aria-expanded') !== 'true') throw new Error(`Select did not open: ${locale} ${width} ${index}`);
      const options = page.locator('[role="listbox"] [data-select-option]');
      if (await options.count() === 0) throw new Error(`Select has no options: ${locale} ${width} ${index}`);
      if (await options.locator('img').count() !== 0) throw new Error(`Select still shows flags: ${locale} ${width} ${index}`);
      await options.first().click();
      if (await trigger.getAttribute('aria-expanded') !== 'false') throw new Error(`Select did not close: ${locale} ${width} ${index}`);
    }
    const language = page.locator('main button[aria-haspopup="menu"]');
    await language.click();
    const languageMenu = page.locator('[role="menu"]');
    await languageMenu.waitFor();
    const languageItems = languageMenu.locator('[role="menuitemradio"]');
    const codes = (await languageItems.allTextContents()).map(value => value.trim()).join(',');
    if (codes !== 'RU,UZ,EN') throw new Error(`Unexpected locale options: ${locale} ${width} ${codes}`);
    const triggerBox = await language.boundingBox();
    const menuBox = await languageMenu.boundingBox();
    if (!triggerBox || !menuBox || Math.abs(triggerBox.width - menuBox.width) > 1) throw new Error(`Locale menu width mismatch: ${locale} ${width}`);
    if (Math.abs(menuBox.top - triggerBox.bottom) > 10) throw new Error(`Locale menu position mismatch: ${locale} ${width}`);
    if (await languageMenu.locator('img').count() !== 0) throw new Error(`Locale menu still shows flags: ${locale} ${width}`);
    await languageItems.nth(['ru', 'uz', 'en'].indexOf(locale)).click();
    if (!(await language.innerText()).startsWith(locale.toUpperCase())) throw new Error(`Locale selection failed: ${locale} ${width}`);
    results.push(`${locale}/${width}/selects+language-menu`);

    await group.locator('button').nth(4).click();
    await page.evaluate(() => {
      window.__productFormSubmitCount = 0;
      document.querySelector('form')?.addEventListener('submit', () => window.__productFormSubmitCount++, true);
    });
    const nextButton = page.locator('button[type="button"]').filter({ hasText: nextLabels[locale] });
    if (await nextButton.count() !== 1) throw new Error(`Next button missing/duplicated: ${locale} ${width}`);
    await nextButton.click();
    if (await group.locator('button').nth(5).getAttribute('aria-current') !== 'step') throw new Error(`Step 5 Next did not advance to step 6: ${locale} ${width}`);
    if (await page.evaluate(() => window.__productFormSubmitCount) !== 0) throw new Error(`Step 5 Next submitted the form: ${locale} ${width}`);
    results.push(`${locale}/${width}/step-5-next-no-submit`);

    for (let index = 0; index < 6; index++) {
      const step = group.locator('button').nth(index);
      await step.click();
      await page.waitForTimeout(200);
      if (await step.getAttribute('aria-current') !== 'step') throw new Error(`Step activation: ${locale} ${width} ${index + 1}`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error(`Step overflow: ${locale} ${width} ${index + 1}`);
      results.push(`${locale}/${width}/step-${index + 1}`);
    }
    const switches = page.locator('main button[role="switch"]:visible');
    if (await switches.count() !== 2) throw new Error(`Publish switches missing: ${locale} ${width}`);
    const publishSwitch = switches.nth(0);
    const initialState = await publishSwitch.getAttribute('aria-checked');
    await publishSwitch.hover();
    if (await publishSwitch.evaluate(element => getComputedStyle(element).backgroundColor) !== 'rgba(0, 0, 0, 0)') throw new Error(`Publish switch hover background is visible: ${locale} ${width}`);
    await publishSwitch.click();
    if (await publishSwitch.getAttribute('aria-checked') === initialState) throw new Error(`Publish switch did not toggle: ${locale} ${width}`);
    await publishSwitch.click();
    if (await publishSwitch.getAttribute('aria-checked') !== initialState) throw new Error(`Publish switch did not restore: ${locale} ${width}`);
    const telegramSwitch = switches.nth(1);
    if (await telegramSwitch.isDisabled()) {
      const telegramState = await telegramSwitch.getAttribute('aria-checked');
      await telegramSwitch.click({ force: true });
      if (await telegramSwitch.getAttribute('aria-checked') !== telegramState) throw new Error(`Disabled Telegram switch toggled: ${locale} ${width}`);
    }
    results.push(`${locale}/${width}/publish-switch`);
    const before = mutationCount;
    await page.locator('button[type="submit"][form]').click();
    await page.waitForTimeout(300);
    if (await group.locator('button').first().getAttribute('aria-current') !== 'step') throw new Error(`Validation did not return to first step: ${locale} ${width}`);
    if (await page.locator('[role="alert"]:visible').count() === 0 || await page.evaluate(() => document.activeElement?.getAttribute('role') !== 'alert')) throw new Error(`Validation summary not focused: ${locale} ${width}`);
    if (mutationCount !== before) throw new Error(`Empty form sent a mutation: ${locale} ${width}`);
    results.push(`${locale}/${width}/empty-validation`);
  }
  return { passed: results.length, results };
}
