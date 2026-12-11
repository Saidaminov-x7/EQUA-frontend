// Full route surface layout and axe audit. Routes are sourced from src/App.tsx.
async (page, workerIndex = 0, workerCount = 1, routeFilter = null, locale = 'ru') => {
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const fs = await import('node:fs/promises');
  await fs.mkdir('artifacts/component-layout', { recursive: true });
  const reportPath = `verification/component-layout-results-${locale}-${workerIndex}.json`;
  await fs.mkdir('verification', { recursive: true });
  const origin = 'http://127.0.0.1:5173';
  const routes = [
    '/', '/login', '/products/new', '/products/edit/fixture', '/products', '/categories',
    '/imports', '/orders', '/reviews', '/finance', '/commerce/promo-codes', '/media',
    '/users', '/users/fixture', '/audit-log', '/knowledge', '/visual-search/audit',
    '/notifications', '/analytics', '/error-logs', '/profile', '/settings',
    '/settings/general', '/settings/announcements', '/settings/devices', '/settings/staff',
    '/system/health', '/system/security', '/system/integrations', '/not-found-audit',
  ];
  const results = [];
  let routePageErrors = [];
  page.on('pageerror', error => routePageErrors.push(error.message));
  await page.route('**/api/backend/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'qa-fixture' } });
    if (path.endsWith('/auth/me')) return route.fulfill({ json: { id: 'qa-admin', name: 'QA', role: 'ADMIN', adminRole: 'SUPER_ADMIN' } });
    if (path.endsWith('/dashboard')) return route.fulfill({ json: { products: { published: 0, pendingReview: 0, rejected: 0 }, orders: { total: 0 }, users: { total: 0 }, finance: { revenue: 0, netProfit: 0, expenses: 0 } } });
    if (path.endsWith('/categories')) return route.fulfill({ json: [] });
    if (path.endsWith('/products')) return route.fulfill({ json: { items: [], pagination: { page: 1, limit: 15, total: 0, pages: 0 } } });
    if (path.endsWith('/orders') || path.endsWith('/staff') || path.endsWith('/integration-diagnostics')) return route.fulfill({ json: [] });
    if (path.endsWith('/reviews')) return route.fulfill({ json: { items: [], pagination: { page: 1, pages: 1, total: 0 } } });
    if (path.endsWith('/system/health')) return route.fulfill({ json: { status: 'HEALTHY', uptimeSeconds: 60, backend: { status: 'UP', latencyMs: 1 }, database: { status: 'UP', latencyMs: 1 }, redis: { status: 'UP', latencyMs: 1 }, memory: { rssMb: 1, heapUsedMb: 1, heapTotalMb: 2, heapUsagePercent: 50 }, nodeVersion: 'fixture', timestamp: new Date().toISOString() } });
    if (path.endsWith('/admin/users/fixture')) return route.fulfill({ json: { id: 'fixture', name: 'QA Fixture', email: 'qa@example.test', phone: '', role: 'USER', adminRole: null, verified: true, isBlocked: false, blockedAt: null, blockedReason: null, createdAt: new Date().toISOString(), avatar: null, lastLoginAt: null, updatedAt: new Date().toISOString() } });
    if (path.endsWith('/activity')) return route.fulfill({ json: { items: [], total: 0, page: 1, limit: 20, totalPages: 0 } });
    if (path.endsWith('/sessions')) return route.fulfill({ json: [] });
    if (path.endsWith('/audit-logs')) return route.fulfill({ json: [] });
    if (path.endsWith('/ai-sessions')) return route.fulfill({ json: { aiSessions: [] } });
    return route.fulfill({ json: { items: [], data: [], total: 0, page: 1, limit: 20, totalPages: 0, meta: { total: 0, page: 1, limit: 20, totalPages: 0 } } });
  });
  const states = [375, 1440].flatMap(width => ['light', 'dark'].flatMap(theme => routes.map(path => ({ width, theme, path }))));
  for (const { width, theme, path } of states.filter((_, index) => index % workerCount === workerIndex).filter(state => !routeFilter || state.path === routeFilter)) {
    routePageErrors = [];
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}${path}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(({ theme, locale }) => {
      localStorage.setItem('lomfini-admin-theme', theme);
      localStorage.setItem('i18nextLng', locale);
    }, { theme, locale });
    await page.goto(`${origin}${path}`, { waitUntil: 'domcontentloaded' });
    await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 6000 }).catch(() => {});
    await page.locator('main').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
    await page.waitForFunction(() => {
      const main = document.querySelector('main');
      return Boolean(main && main.innerText.trim().length >= 20);
    }, { timeout: 3000 }).catch(() => {});
    const routeState = await page.evaluate(expected => {
      const main = document.querySelector('main');
      const text = (main?.innerText || '').trim();
      const pathMatches = location.pathname === expected || (expected === '/settings' && location.pathname === '/settings/general');
      return { landedPath: location.pathname, pathMatches, visibleMainText: text.length, mainText: text.slice(0, 100) };
    }, path);
    if (!routeState.pathMatches || routeState.visibleMainText < 20) {
      const result = { path, width, theme, status: 'NOT_TESTED', reason: !routeState.pathMatches ? 'redirect-or-route-mismatch' : 'empty-main', routeState, runtimeErrors: routePageErrors };
      results.push(result);
      await fs.writeFile(reportPath, JSON.stringify({ routes: routes.length, states: results.length, results }, null, 2));
      await page.screenshot({ path:`artifacts/component-layout/${width}-${theme}-${path.replaceAll('/','_')||'home'}-not-tested.png`, fullPage:true }).catch(() => {});
      continue;
    }
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const geometry = await page.evaluate(() => {
      const visible = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none';
      const rgb = value => {
        const srgb = value.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/);
        if (srgb) return [Number(srgb[1]) * 255, Number(srgb[2]) * 255, Number(srgb[3]) * 255, srgb[4] === undefined ? 1 : Number(srgb[4])];
        const match = value.match(/rgba?\(([^)]+)\)/);
        if (!match) return null;
        const parts = match[1].split(/[,/\s]+/).filter(Boolean).map(Number);
        return [parts[0], parts[1], parts[2], parts[3] ?? 1];
      };
      const composite = (front, back) => {
        const alpha = front[3] + back[3] * (1 - front[3]);
        if (!alpha) return back;
        return [0,1,2].map(i => (front[i] * front[3] + back[i] * back[3] * (1-front[3])) / alpha).concat(alpha);
      };
      const linear = n => { n /= 255; return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4; };
      const luminance = c => .2126 * linear(c[0]) + .7152 * linear(c[1]) + .0722 * linear(c[2]);
      const contrast = (a,b) => (Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
      const buttons = [...document.querySelectorAll('button')].filter(visible).map(button => {
        const b = button.getBoundingClientRect(); const p = button.parentElement?.getBoundingClientRect();
        const parentStyle = button.parentElement && getComputedStyle(button.parentElement);
        const isHorizontalScrollArea = !!button.parentElement && ['auto','scroll'].includes(parentStyle.overflowX) && button.parentElement.scrollWidth > button.parentElement.clientWidth;
        return { label: button.getAttribute('aria-label') || button.innerText.trim().slice(0, 50), outsideParent: !!p && !isHorizontalScrollArea && (b.left < p.left - 2 || b.right > p.right + 2 || b.top < p.top - 2 || b.bottom > p.bottom + 2) };
      });
      const root = document.querySelector('main') || document.querySelector('#root');
      // Only report content that crosses a non-scrollable clipping ancestor. Normal vertical page/main scrolling and SVG path geometry are not layout overflows.
      const overflow = root ? [...root.querySelectorAll('*')].filter(visible).filter(e => !e.closest('svg')).flatMap(e => {
        const b = e.getBoundingClientRect(); let ancestor = e.parentElement;
        const ownStyle = getComputedStyle(e);
        if ((['auto','scroll'].includes(ownStyle.overflowX) && e.scrollWidth > e.clientWidth) || (['auto','scroll'].includes(ownStyle.overflowY) && e.scrollHeight > e.clientHeight)) return [];
        while (ancestor && ancestor !== root.parentElement) {
          const style = getComputedStyle(ancestor);
          const scrollsX = ['auto','scroll'].includes(style.overflowX) && ancestor.scrollWidth > ancestor.clientWidth;
          const scrollsY = ['auto','scroll'].includes(style.overflowY) && ancestor.scrollHeight > ancestor.clientHeight;
          // Descendants intentionally extend beyond a scroll area's viewport; keyboard/screen-reader accessibility is checked separately by axe.
          if (scrollsX || scrollsY) break;
          const clipX = ['hidden','clip'].includes(style.overflowX);
          const clipY = ['hidden','clip'].includes(style.overflowY);
          if (clipX || clipY) {
            const a = ancestor.getBoundingClientRect();
            const clipped = (clipX && (b.left < a.left - 2 || b.right > a.right + 2)) || (clipY && (b.top < a.top - 2 || b.bottom > a.bottom + 2));
            if (clipped) return [{ tag:e.tagName, text:(e.innerText||'').trim().slice(0,60), clippedBy:ancestor.tagName, rect:b.toJSON(), clipRect:a.toJSON() }];
          }
          ancestor = ancestor.parentElement;
        }
        return [];
      }) : [];
      const textIssues = [];
      const textUnverified = [];
      let textMeasured = 0;
      const walker = root && document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      if (walker) while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.nodeValue.trim() || !visible(node.parentElement)) continue;
        const el = node.parentElement, style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        let background = [255,255,255,1], current = el;
        const layers = [];
        let unsupported = false;
        while (current && current !== document.documentElement) {
          const currentStyle = getComputedStyle(current);
          const layer = rgb(currentStyle.backgroundColor);
          if (!layer || currentStyle.backgroundImage !== 'none' || Number(currentStyle.opacity) !== 1) unsupported = true;
          if (layer && layer[3] > 0) layers.push(layer);
          current = current.parentElement;
        }
        for (const layer of layers.reverse()) background = composite(layer, background);
        const foreground = rgb(style.color);
        if (!foreground || unsupported) {
          textUnverified.push({ text: node.nodeValue.trim().slice(0,60), reason: 'unsupported color, opacity or background image' });
          continue;
        }
        const ratio = contrast(composite(foreground, background), background);
        const large = parseFloat(style.fontSize) >= 24 || (parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700);
        const threshold = large ? 3 : 4.5;
        textMeasured++;
        if (ratio < threshold) textIssues.push({ text:node.nodeValue.trim().slice(0,60), ratio:+ratio.toFixed(2), threshold });
      }
      return { horizontalOverflow: document.documentElement.scrollWidth > innerWidth, buttons, overflow, textIssues, textMeasured, textUnverified };
    });
    const result = { path, width, theme, status: 'TESTED', routeState, violations: axe.violations.map(v => ({ id:v.id, impact:v.impact, nodes:v.nodes.length, summary:v.nodes.slice(0,3).map(n=>n.failureSummary) })), ...geometry };
    results.push(result);
    await fs.writeFile(reportPath, JSON.stringify({ routes: routes.length, states: results.length, results }, null, 2));
    if (result.violations.length || result.horizontalOverflow || result.overflow.length || result.textIssues.length || result.buttons.some(b=>b.outsideParent)) {
      await page.screenshot({ path:`artifacts/component-layout/${width}-${theme}-${path.replaceAll('/','_')||'home'}.png`, fullPage:true });
    }
  }
  return { routes: routes.length, states: results.length, results };
}
