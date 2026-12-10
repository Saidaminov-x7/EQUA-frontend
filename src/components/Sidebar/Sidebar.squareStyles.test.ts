import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const styles = readFileSync(new URL('../../index.css', import.meta.url), 'utf8');

describe('sidebar geometry contract', () => {
  it('keeps the shared control radius square', () => {
    expect(styles).toMatch(/--radius-control:\s*0;/);
  });

  it('uses the shared square token for active and inactive navigation links', () => {
    expect(styles).toMatch(/\.equa-admin-shell \.admin-drawer-link\s*\{[^}]*border-radius:\s*var\(--radius-control\)\s*!important;/);
    expect(styles).toMatch(/\.dark \.equa-admin-shell \.admin-drawer-link\.is-active\s*\{[^}]*border-radius:\s*var\(--radius-control\)\s*!important;/);
  });
});
