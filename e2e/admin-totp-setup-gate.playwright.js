import { chromium } from '@playwright/test';

const origin = process.env.LOMFINI_ADMIN_E2E_ORIGIN || 'http://127.0.0.1:5178';
const browser = await chromium.launch({ headless: true });
const labels = {
  ru: { title: 'Настройте двухфакторную защиту администратора', enable: 'Включить 2FA', setup: 'Настройка двухфакторной аутентификации', confirm: 'Подтвердить и включить', recovery: 'Сохраните резервные коды', acknowledge: 'Я сохранил резервные коды в безопасном месте.', done: 'Готово' },
  uz: { title: 'Administrator uchun ikki bosqichli himoyani sozlang', enable: '2FA ni yoqish', setup: 'Ikki bosqichli autentifikatsiyani sozlash', confirm: 'Tasdiqlash va yoqish', recovery: 'Zaxira kodlarini saqlang', acknowledge: 'Zaxira kodlarini xavfsiz joyda saqladim.', done: 'Tayyor' },
  en: { title: 'Set up administrator two-factor authentication', enable: 'Enable 2FA', setup: 'Set up two-factor authentication', confirm: 'Verify and enable', recovery: 'Save your recovery codes', acknowledge: 'I have saved the recovery codes in a secure place.', done: 'Done' },
};
const results = [];

try {
  for (const locale of ['ru', 'uz', 'en']) {
    for (const viewport of [{ width: 375, height: 812 }, { width: 1440, height: 900 }]) {
      const page = await browser.newPage({ viewport });
      let totpEnabled = false;
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      page.on('console', (message) => { if (message.type() === 'error') pageErrors.push(message.text()); });
      await page.addInitScript((language) => localStorage.setItem('i18nextLng', language), locale);
      const requested = [];
      await page.route('**/api/backend/**', async (route) => {
        const request = route.request();
        const path = new URL(request.url()).pathname.replace('/api/backend', '');
        requested.push(`${request.method()} ${path}`);
        if (path === '/auth/csrf') return route.fulfill({ json: { csrfToken: 'fixture-csrf' } });
        if (path === '/auth/refresh') return route.fulfill({ json: { accessToken: 'fixture-token' } });
        if (path === '/auth/me') return route.fulfill({ json: { id: `fixture-${locale}`, name: 'QA Admin', role: 'ADMIN', adminRole: 'SUPER_ADMIN' } });
        if (path === '/auth/admin/totp/status') return route.fulfill({ json: { enabled: totpEnabled, unusedRecoveryCodes: totpEnabled ? 8 : 0 } });
        if (path === '/auth/admin/totp/setup') return route.fulfill({ json: { setupToken: 'fixture-setup', secret: 'JBSWY3DPEHPK3PXP', otpauthUri: 'otpauth://totp/LOMFINI:test', qrCodeDataUrl: 'data:image/png;base64,AA==', expiresInSeconds: 300 } });
        if (path === '/auth/admin/totp/enable') {
          totpEnabled = true;
          return route.fulfill({ json: { recoveryCodes: ['RECOVERY-ONE', 'RECOVERY-TWO'] } });
        }
        if (path.endsWith('/admin/dashboard')) return route.fulfill({ json: { products: { published: 0, pendingReview: 0, rejected: 0 }, orders: { total: 0 }, users: { total: 0 }, finance: { revenue: 0, netProfit: 0, expenses: 0 } } });
        return route.fulfill({ status: 403, json: { code: 'ADMIN_TOTP_SETUP_REQUIRED', message: 'fixture' } });
      });

      await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
      try {
        await page.getByRole('main').getByRole('heading', { name: labels[locale].title }).waitFor({ state: 'visible', timeout: 8000 });
      } catch (error) {
        console.error('TOTP gate diagnostics', { locale, url: page.url(), text: await page.locator('body').innerText(), requested, pageErrors });
        await page.screenshot({ path: `artifacts/admin-totp-gate-${locale}-${viewport.width}.png` });
        throw error;
      }
      if (requested.some((request) => request.includes('/dashboard'))) throw new Error(`${locale}: dashboard API was requested before TOTP setup`);
      await page.getByRole('button', { name: labels[locale].enable }).click();
      await page.getByRole('dialog').getByRole('heading', { name: labels[locale].setup }).waitFor({ state: 'visible' });
      await page.getByRole('dialog').locator('input[autocomplete="one-time-code"]').fill('123456');
      await page.getByRole('dialog').getByRole('button', { name: labels[locale].confirm }).click();
      await page.getByRole('dialog').getByRole('heading', { name: labels[locale].recovery }).waitFor({ state: 'visible' });
      await page.getByText('RECOVERY-ONE').waitFor({ state: 'visible' });
      await page.getByText(labels[locale].acknowledge, { exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: labels[locale].done }).click();
      await page.waitForFunction(() => !document.querySelector('main')?.innerText.includes('TOTP_SETUP_REQUIRED'));
      await page.waitForFunction(() => performance.getEntriesByType('resource').some((entry) => entry.name.includes('/dashboard')));
      if (!requested.includes('GET /auth/admin/totp/status') || !requested.includes('POST /auth/admin/totp/setup')) {
        throw new Error(`${locale}: security status/setup API was not called`);
      }
      if (!requested.includes('POST /auth/admin/totp/enable')) throw new Error(`${locale}: TOTP enable API was not called`);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
        throw new Error(`${locale}/${viewport.width}: setup screen overflows horizontally`);
      }
      results.push(`${locale}/${viewport.width}`);
      await page.close();
    }
  }
  console.log(`PASS mandatory TOTP setup gate and setup dialog: ${results.join(', ')}`);
} finally {
  await browser.close();
}
