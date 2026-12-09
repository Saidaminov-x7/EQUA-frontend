import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../', import.meta.url);

describe('admin panel discovery policy', () => {
  it('asks crawlers not to index the admin host and its SPA routes', () => {
    const robots = readFileSync(new URL('public/robots.txt', root), 'utf8');
    const html = readFileSync(new URL('index.html', root), 'utf8');
    const vercel = JSON.parse(readFileSync(new URL('vercel.json', root), 'utf8')) as {
      rewrites?: Array<{ source: string; destination: string }>;
      headers?: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };

    expect(robots).toMatch(/^User-agent:\s*\*\s*\r?\nDisallow:\s*\/\s*$/im);
    expect(html).toMatch(/<meta\s+name=["']robots["']\s+content=["']noindex,\s*nofollow,\s*noarchive,\s*nosnippet["']\s*\/?\s*>/i);
    expect(html).toMatch(/<title>EQUA \| Personal OS<\/title>/i);
    expect(html).not.toMatch(/<meta\s+name=["']description["']\s+content=["'][^"']+\s*\/?\s*>/i);
    expect(vercel.headers?.some(({ source, headers }) => source === '/(.*)' && headers.some(({ key, value }) => key.toLowerCase() === 'x-robots-tag' && value === 'noindex, nofollow, noarchive, nosnippet'))).toBe(true);
    expect(vercel.headers?.some(({ source, headers }) => source === '/(.*)' && headers.some(({ key, value }) => key.toLowerCase() === 'cross-origin-opener-policy' && value === 'same-origin'))).toBe(true);
    expect(vercel.rewrites?.[0]).toEqual({ source: '/api/backend/:path*', destination: 'https://api-production-7481b3b7.up.railway.app/:path*' });
    expect(vercel.rewrites?.some(({ source, destination }) => source === '/((?!assets/|llms.txt|ai-catalog.json).*)' && destination === '/index.html')).toBe(true);
    expect(vercel.headers?.some(({ source, headers }) => source === '/api/backend/(.*)' && headers.some(({ key, value }) => key.toLowerCase() === 'x-vercel-enable-rewrite-caching' && value === '0'))).toBe(true);
  });

  it('opts the admin document out of browser page translation to protect React-owned DOM', () => {
    const html = readFileSync(new URL('index.html', root), 'utf8');

    expect(html).toMatch(/<html\b[^>]*\btranslate=["']no["'][^>]*\bclass=["'][^"']*\bnotranslate\b/i);
    expect(html).toMatch(/<meta\s+name=["']google["']\s+content=["']notranslate["']\s*\/?\s*>/i);
    expect(html).toMatch(/<div\s+id=["']root["'][^>]*\btranslate=["']no["'][^>]*\bclass=["'][^"']*\bnotranslate\b/i);
  });

});
