import { describe, expect, it } from 'vitest';
import { getAdminDocumentTitle } from './pageTitle';

describe('getAdminDocumentTitle', () => {
  it('uses the branded command center title when no page title is available', () => {
    expect(getAdminDocumentTitle()).toBe('Command Center | EQUA ADMIN');
    expect(getAdminDocumentTitle('EQUA Command Center')).toBe('Command Center | EQUA ADMIN');
  });

  it('adds the same brand suffix to every page title', () => {
    expect(getAdminDocumentTitle('Каталог товаров')).toBe('Каталог товаров | EQUA ADMIN');
    expect(getAdminDocumentTitle('  ')).toBe('Command Center | EQUA ADMIN');
  });
});
