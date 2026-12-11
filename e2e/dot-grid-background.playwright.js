import { expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const baseURL = process.env.BASE_URL ?? 'http://127.0.0.1:4173';

export default async function dotGridBackground(page) {
  const screenshotDirectory = process.env.DOT_GRID_SCREENSHOT_DIR;
  if (screenshotDirectory) await mkdir(screenshotDirectory, { recursive: true });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    const originalClearRect = CanvasRenderingContext2D.prototype.clearRect;
    const originalArc = CanvasRenderingContext2D.prototype.arc;
    window.__dotGridFrameCount = 0;
    window.__dotGridMaxRadius = 0;
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.classList.contains('admin-dot-grid-canvas')) window.__dotGridFrameCount += 1;
      return originalClearRect.apply(this, args);
    };
    CanvasRenderingContext2D.prototype.arc = function (x, y, radius, ...args) {
      if (this.canvas.classList.contains('admin-dot-grid-canvas')) window.__dotGridMaxRadius = Math.max(window.__dotGridMaxRadius, radius);
      return originalArc.call(this, x, y, radius, ...args);
    };
  });
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/csrf')) return route.fulfill({ json: { csrfToken: 'dot-grid-qa-csrf' } });
    if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'dot-grid-qa-token' } });
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'dot-grid-qa', name: 'QA', email: 'qa@example.invalid', role: 'ADMIN', adminRole: 'SUPER_ADMIN' } });
    if (path.endsWith('/dashboard')) return route.fulfill({ json: { products: { published: 0, pendingReview: 0, rejected: 0 }, orders: { total: 0 }, users: { total: 0 }, finance: { revenue: 0, netProfit: 0, expenses: 0 } } });
    if (path.endsWith('/categories')) return route.fulfill({ json: [] });
    return route.fulfill({ json: {} });
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseURL}/login`, { waitUntil: 'networkidle' });
  await page.locator('#login-email').waitFor({ state: 'visible' });
  await expect(page.locator('.admin-dot-grid-canvas')).toHaveCount(0);

  for (const width of [375, 768, 1440]) {
    for (const theme of ['light', 'dark']) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(value => localStorage.setItem('lomfini-admin-theme', value), theme);
      await page.goto(`${baseURL}/`, { waitUntil: 'networkidle' });
      await page.locator('main').first().waitFor({ state: 'visible' });
      await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 10000 });
      const canvas = page.locator('.admin-dot-grid-canvas');
      await expect(canvas).toHaveCount(1);

      const initial = await canvas.evaluate(element => {
        const rect = element.getBoundingClientRect();
        const main = element.parentElement.getBoundingClientRect();
        const style = getComputedStyle(element);
        const context = element.getContext('2d');
        const surface = document.querySelector('.admin-page-frame .admin-dot-grid-surface');
        const surfaceRect = surface.getBoundingClientRect();
        const surfaceColor = getComputedStyle(surface).backgroundColor;
        const alphaMatch = surfaceColor.match(/(?:,|\/)\s*([\d.]+)\s*\)$/);
        const pixels = context.getImageData(0, 0, Math.min(160, element.width), Math.min(160, element.height)).data;
        const colors = new Set();
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 0) colors.add(`${pixels[i]},${pixels[i + 1]},${pixels[i + 2]}`);
        const scaleX = element.width / rect.width;
        const scaleY = element.height / rect.height;
        let hasDotUnderSurface = false;
        for (let x = 18; x < rect.width && !hasDotUnderSurface; x += 36) {
          for (let y = 18; y < rect.height; y += 36) {
            const clientX = rect.left + x;
            const clientY = rect.top + y;
            if (clientX < surfaceRect.left || clientX > surfaceRect.right || clientY < surfaceRect.top || clientY > surfaceRect.bottom) continue;
            if (context.getImageData(Math.round(x * scaleX), Math.round(y * scaleY), 1, 1).data[3] > 0) {
              hasDotUnderSurface = true;
              break;
            }
          }
        }
        return {
          ariaHidden: element.getAttribute('aria-hidden'),
          pointerEvents: style.pointerEvents,
          width: rect.width,
          height: rect.height,
          alignsWithMain: Math.abs(rect.left - main.left) < 1 && Math.abs(rect.top - main.top) < 1 && Math.abs(rect.width - main.width) < 1 && rect.height >= main.height,
          colors: [...colors],
          surfaceAlpha: alphaMatch ? Number(alphaMatch[1]) : 1,
          hasDotUnderSurface,
        };
      });
      expect(initial.ariaHidden).toBe('true');
      expect(initial.pointerEvents).toBe('none');
      expect(initial.alignsWithMain).toBe(true);
      expect(initial.colors.some(color => color.split(',').map(Number).every(channel => theme === 'dark' ? channel > 160 : channel < 80))).toBe(true);
      expect(initial.surfaceAlpha).toBeCloseTo(0.7);
      expect(initial.hasDotUnderSurface).toBe(true);
      if (screenshotDirectory) {
        await page.screenshot({ path: join(screenshotDirectory, `dot-grid-${theme}-${width}.png`) });
      }

      const initialFrameCount = await page.evaluate(() => window.__dotGridFrameCount);
      if (width < 1024) {
        await page.evaluate(() => { window.__dotGridMaxRadius = 0; });
        await page.waitForTimeout(1100);
        const automaticFrames = await page.evaluate(start => window.__dotGridFrameCount - start, initialFrameCount);
        expect(automaticFrames).toBeGreaterThanOrEqual(10);
        expect(automaticFrames).toBeLessThanOrEqual(40);
        expect(await page.evaluate(() => window.__dotGridMaxRadius)).toBeGreaterThan(1.5);
      } else {
        await page.waitForTimeout(400);
        const idleFrames = await page.evaluate(start => window.__dotGridFrameCount - start, initialFrameCount);
        expect(idleFrames).toBeLessThanOrEqual(1);

        const mainBounds = await page.locator('main').first().boundingBox();
        await page.evaluate(() => { window.__dotGridMaxRadius = 0; });
        await page.mouse.move(mainBounds.x + mainBounds.width - 100, mainBounds.y + mainBounds.height - 100);
        const pointerStart = await page.evaluate(() => window.__dotGridFrameCount);
        await page.waitForTimeout(750);
        const pointerFrames = await page.evaluate(start => window.__dotGridFrameCount - start, pointerStart);
        expect(pointerFrames).toBeGreaterThanOrEqual(5);
        expect(pointerFrames).toBeLessThanOrEqual(30);
        expect(await page.evaluate(() => window.__dotGridMaxRadius)).toBeGreaterThan(3.5);
        if (screenshotDirectory) await page.screenshot({ path: join(screenshotDirectory, 'dot-grid-pointer-desktop.png') });
        await page.mouse.move(0, 0);
      }

      if (theme === 'dark' && width === 1440) {
        await page.goto(`${baseURL}/settings/general`, { waitUntil: 'networkidle' });
        await page.locator('[data-action-id="admin.theme.toggle"]').waitFor({ state: 'visible' });
        await page.locator('[data-action-id="admin.theme.toggle"]').click();
        await expect.poll(() => page.locator('html').evaluate(element => element.classList.contains('dark'))).toBe(false);
        await expect.poll(() => canvas.evaluate(element => {
          const pixels = element.getContext('2d').getImageData(0, 0, Math.min(160, element.width), Math.min(160, element.height)).data;
          for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 0 && pixels[i] === 42 && pixels[i + 1] === 42) return true;
          return false;
        })).toBe(true);
      }

      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect.poll(() => page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
      await page.waitForTimeout(500);
      await page.evaluate(() => { window.__dotGridMaxRadius = 0; });
      await page.waitForTimeout(250);
      expect(await page.evaluate(() => window.__dotGridMaxRadius)).toBeLessThanOrEqual(1.5);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
  }

  await page.goto(`${baseURL}/settings/general`, { waitUntil: 'networkidle' });
  await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 10000 });
  await expect(page.locator('.admin-dot-grid-canvas')).toHaveCount(1);
  const scrollCoverage = await page.locator('main').first().evaluate(async main => {
    main.scrollTop = main.scrollHeight;
    await new Promise(resolve => {
      let lastScrollTop = main.scrollTop;
      let stableFrames = 0;
      const checkScroll = () => {
        if (main.scrollTop === lastScrollTop) stableFrames += 1;
        else {
          lastScrollTop = main.scrollTop;
          stableFrames = 0;
        }
        if (stableFrames >= 3) resolve();
        else requestAnimationFrame(checkScroll);
      };
      requestAnimationFrame(checkScroll);
    });
    const canvas = main.querySelector('.admin-dot-grid-canvas');
    const canvasRect = canvas.getBoundingClientRect();
    const mainRect = main.getBoundingClientRect();
    return {
      scrollTop: main.scrollTop,
      scrollHeight: main.scrollHeight,
      clientHeight: main.clientHeight,
      alignedWithVisibleArea: Math.abs(canvasRect.left - mainRect.left) < 1
        && Math.abs(canvasRect.top - mainRect.top) < 1
        && Math.abs(canvasRect.width - mainRect.width) < 1
        && Math.abs(canvasRect.height - mainRect.height) < 1,
      hasVisibleDots: canvas.getContext('2d').getImageData(18, 18, 1, 1).data[3] > 0,
    };
  });
  expect(scrollCoverage.scrollHeight).toBeGreaterThan(scrollCoverage.clientHeight * 1.5);
  expect(scrollCoverage.scrollTop).toBeGreaterThan(0);
  expect(scrollCoverage.alignedWithVisibleArea).toBe(true);
  expect(scrollCoverage.hasVisibleDots).toBe(true);
  if (screenshotDirectory) await page.screenshot({ path: join(screenshotDirectory, 'dot-grid-settings-bottom.png') });
  expect(pageErrors).toEqual([]);

  const browser = page.context().browser();
  if (browser) {
    const touchContext = await browser.newContext({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    try {
      const touchPage = await touchContext.newPage();
      await touchPage.addInitScript(() => {
        const originalClearRect = CanvasRenderingContext2D.prototype.clearRect;
        const originalArc = CanvasRenderingContext2D.prototype.arc;
        window.__dotGridFrameCount = 0;
        window.__dotGridMaxRadius = 0;
        CanvasRenderingContext2D.prototype.clearRect = function (...args) {
          if (this.canvas.classList.contains('admin-dot-grid-canvas')) window.__dotGridFrameCount += 1;
          return originalClearRect.apply(this, args);
        };
        CanvasRenderingContext2D.prototype.arc = function (x, y, radius, ...args) {
          if (this.canvas.classList.contains('admin-dot-grid-canvas')) window.__dotGridMaxRadius = Math.max(window.__dotGridMaxRadius, radius);
          return originalArc.call(this, x, y, radius, ...args);
        };
      });
      await touchPage.route('**/api/**', route => {
        const path = new URL(route.request().url()).pathname;
        if (path.endsWith('/auth/csrf')) return route.fulfill({ json: { csrfToken: 'dot-grid-tablet-qa-csrf' } });
        if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'dot-grid-tablet-qa-token' } });
        if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'dot-grid-tablet-qa', name: 'QA', email: 'qa@example.invalid', role: 'ADMIN', adminRole: 'SUPER_ADMIN' } });
        if (path.endsWith('/dashboard')) return route.fulfill({ json: { products: { published: 0, pendingReview: 0, rejected: 0 }, orders: { total: 0 }, users: { total: 0 }, finance: { revenue: 0, netProfit: 0, expenses: 0 } } });
        if (path.endsWith('/categories')) return route.fulfill({ json: [] });
        return route.fulfill({ json: {} });
      });
      await touchPage.goto(`${baseURL}/`, { waitUntil: 'networkidle' });
      await touchPage.locator('.admin-dot-grid-canvas').waitFor({ state: 'visible' });
      await touchPage.locator('#static-loader').waitFor({ state: 'detached', timeout: 10000 });
      expect(await touchPage.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)).toBe(false);
      const touchStart = await touchPage.evaluate(() => window.__dotGridFrameCount);
      await touchPage.waitForTimeout(1100);
      const touchFrames = await touchPage.evaluate(start => window.__dotGridFrameCount - start, touchStart);
      expect(touchFrames).toBeGreaterThanOrEqual(10);
      expect(touchFrames).toBeLessThanOrEqual(40);
      expect(await touchPage.evaluate(() => window.__dotGridMaxRadius)).toBeGreaterThan(1.5);
      if (screenshotDirectory) await touchPage.screenshot({ path: join(screenshotDirectory, 'dot-grid-touch-tablet-landscape-1024.png') });
    } finally {
      await touchContext.close();
    }
  }
}
