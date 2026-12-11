import { chromium } from '@playwright/test';

// Run against a local Vite server: node e2e/file-upload-regression.playwright.js
const origin = process.env.LOMFINI_ADMIN_E2E_ORIGIN || 'http://127.0.0.1:5173';
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => localStorage.setItem('i18nextLng', 'ru'));
  await page.route('**/api/backend/**', (route) => route.fulfill({ status: 401, json: {} }));
  await page.goto(`${origin}/login`);
  await page.locator('#static-loader').waitFor({ state: 'detached', timeout: 15_000 });
  await page.evaluate(async () => {
    window.__revokedPreviews = [];
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.revokeObjectURL = (url) => { window.__revokedPreviews.push(url); revoke(url); };
    const { default: React } = await import('/node_modules/.vite/deps/react.js');
    const { default: ReactDOM } = await import('/node_modules/.vite/deps/react-dom_client.js');
    const { FileUpload } = await import('/src/components/ui/FileUpload.tsx');
    const host = document.createElement('div');
    host.id = 'file-upload-fixture';
    document.body.appendChild(host);
    window.__uploadCalls = 0;
    ReactDOM.createRoot(host).render(React.createElement(FileUpload, {
      multiple: true, accept: '*/*', onUpload: () => {
        window.__uploadCalls += 1;
        return new Promise((resolve, reject) => { window.__finishUpload = resolve; window.__failUpload = reject; });
      },
    }));
  });
  const fixture = page.locator('#file-upload-fixture');
  await fixture.locator('input[type=file]').setInputFiles([
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('example') },
    { name: 'image.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a9sAAAAASUVORK5CYII=', 'base64') },
  ]);
  await fixture.getByText('notes.txt').waitFor();
  if (await fixture.locator('img[alt="notes.txt"]').count() !== 0 || await fixture.locator('img[alt="image.png"]').count() !== 1) {
    throw new Error('Image preview is associated with the wrong file');
  }
  await fixture.getByRole('button', { name: 'Удалить image.png' }).click();
  if (await page.evaluate(() => window.__revokedPreviews.length) !== 1) {
    throw new Error('Removed image preview URL was not revoked');
  }
  const submit = fixture.getByRole('button', { name: /Загрузить файлы \(1\)/ });
  await submit.evaluate((button) => { button.click(); button.click(); });
  if (await page.evaluate(() => window.__uploadCalls) !== 1 || !await submit.isDisabled()) {
    throw new Error('Upload was not protected from repeated submission');
  }
  await page.evaluate(() => window.__finishUpload());
  await fixture.getByText('notes.txt').waitFor({ state: 'detached' });
  await fixture.locator('input[type=file]').setInputFiles({ name: 'retry.txt', mimeType: 'text/plain', buffer: Buffer.from('retry') });
  await fixture.getByRole('button', { name: /Загрузить файлы \(1\)/ }).click();
  await page.evaluate(() => window.__failUpload(new Error('fixture failure')));
  await fixture.getByRole('alert').waitFor();
  if (!await fixture.getByText('retry.txt').isVisible()) throw new Error('Failed upload removed the selected file');
  await fixture.getByRole('button', { name: /Загрузить файлы \(1\)/ }).click();
  if (await page.evaluate(() => window.__uploadCalls) !== 3) throw new Error('Upload retry did not run');
  await page.evaluate(() => window.__finishUpload());
  await fixture.getByText('retry.txt').waitFor({ state: 'detached' });
  console.log('PASS: mixed previews, cleanup, duplicate submission and retry');
} finally {
  await browser.close();
}
