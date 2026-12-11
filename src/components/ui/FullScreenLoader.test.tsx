import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FullScreenLoader } from './FullScreenLoader';

describe('admin brand loader', () => {
  it('shows the static EQUA mark and spinner without the animated SVG component', () => {
    const markup = renderToStaticMarkup(<FullScreenLoader />);

    expect(markup).toContain('src="/brand/equa-symbol.svg"');
    expect(markup).toContain('admin-full-screen-loader');
    expect(markup).toContain('pointer-events-auto');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('animate-spin');
    expect(markup).toContain('admin-spinner-ring');
    expect(markup).not.toContain('equa-loader-mark');
    expect(markup).not.toContain('<animate');
  });

  it('uses a static logo in the pre-React loader and no longer waits for logo animation', () => {
    const html = readFileSync('index.html', 'utf8');

    expect(html).toContain('src="/brand/equa-symbol.svg"');
    expect(html).toContain('static-loader-spinner');
    expect(html).toContain('border-right-color:transparent');
    expect(html).not.toContain('--sl-accent:#244fc7');
    expect(html).toContain('pointer-events:auto');
    expect(html).toContain('static-loader-content');
    expect(html).not.toMatch(/<svg\b[\s\S]*?<animate\b/);
    expect(html).not.toContain("addEventListener('animationend'");
    const startupScript = html.match(/<script>\s*(\/\/ Keep the startup overlay[\s\S]*?)<\/script>/)?.[1];
    expect(startupScript).toBeDefined();
    expect(() => new Script(startupScript ?? '')).not.toThrow();
  });

  it('styles every scroll area with neutral theme-aware scrollbar tokens', () => {
    const css = readFileSync('src/index.css', 'utf8');

    expect(css).toContain('--color-scrollbar-thumb:');
    expect(css).toContain('--color-scrollbar-thumb-hover:');
    expect(css).toContain('scrollbar-color: var(--color-scrollbar-thumb) transparent');
    expect(css).toContain('background: var(--color-scrollbar-thumb)');
    expect(css).toContain('background-color: var(--color-scrollbar-thumb-hover)');
    expect(css).toContain('*::-webkit-scrollbar-button');
    expect(css).toContain('.admin-loader-mark { width: 72px; height: 72px;');
    expect(css).toContain('.admin-spinner-ring { border-color: currentColor !important; border-right-color: transparent !important;');
    expect(css).toContain('.admin-spinner-icon { color: currentColor;');
    expect(css).toContain('@media (min-width: 1024px)');
    expect(css).toContain('.admin-loader-mark { width: 88px; height: 88px;');
    expect(css).toContain('html:has(.admin-full-screen-loader)');
    expect(css).not.toMatch(/scrollbar-color:\s*color-mix\([^;]*color-primary/);
    expect(css).not.toMatch(/scrollbar-thumb\s*\{[^}]*color-primary/s);
  });

  it('renders a full-width rounded language menu without a scrollbar', () => {
    const loginPage = readFileSync('src/pages/LoginPage.tsx', 'utf8');

    expect(loginPage).toContain('inline-flex size-11 items-center justify-center border border-app bg-surface');
    expect(loginPage).toContain('contentClassName="!w-[88px] min-w-0 rounded-[var(--radius-input)] border border-app bg-surface p-0 shadow-xl"');
    expect(loginPage).toMatch(/contentClassName="!w-\[88px\][^\n]+"\s+scrollable=\{false\}/);
    expect(loginPage).toContain('flex h-20 w-full items-center justify-center');
    expect(loginPage).not.toContain('matchTriggerWidth');
  });
});
