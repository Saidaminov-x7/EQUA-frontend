// Run with Playwright MCP browser_run_code_unsafe against an isolated Vite server on port 5178.
async page => {
  const origin = 'http://127.0.0.1:5178';
  await page.unrouteAll({ behavior: 'wait' });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/api/backend/**', async route => {
    const url = route.request().url();
    if (url.endsWith('/auth/refresh')) {
      await page.waitForTimeout(1500);
      return route.fulfill({ json: { accessToken: 'fixture' } });
    }
    if (url.endsWith('/auth/me')) {
      return route.fulfill({ json: { id: 'fixture', role: 'ADMIN', adminRole: 'SUPER_ADMIN', name: 'Test' } });
    }
    return route.fulfill({ status: 503, json: { error: 'isolated fixture' } });
  });
  await page.route('**/brand/lomfini-mark.svg', async route => {
    const response = await route.fetch();
    await page.waitForTimeout(1100);
    await route.fulfill({ response });
  });

  await page.goto(`${origin}/settings/general`, { waitUntil: 'domcontentloaded' });
  await page.locator('#static-loader-logo').waitFor({ state: 'attached' });
  await page.locator('.lomfini-loader-mark').waitFor({ state: 'attached' });
  await page.waitForFunction(() => {
    const images = [document.querySelector('#static-loader-logo'), document.querySelector('.lomfini-loader-mark')];
    return images.every(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0);
  });

  const state = await page.evaluate(() => {
    const readAnimation = image => {
      const animation = image.getAnimations()[0];
      return {
        progress: animation?.effect?.getComputedTiming().progress ?? null,
        duration: animation?.effect?.getTiming().duration ?? null,
      };
    };
    return {
      staticProgress: readAnimation(document.querySelector('#static-loader-logo')),
      reactProgress: readAnimation(document.querySelector('.lomfini-loader-mark')),
    };
  });
  if ([state.staticProgress, state.reactProgress].some(animation => animation.progress === null || animation.progress > 0.1 || animation.duration !== 1200)) {
    throw new Error(`Logo reveal must restart from its first frame and finish in 1.2 seconds: ${JSON.stringify(state)}`);
  }
  return state;
}
