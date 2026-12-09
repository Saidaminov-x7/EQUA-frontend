import { describe, expect, it, vi } from 'vitest';
import { getAdminScrollContent } from './adminScrollContent';

describe('getAdminScrollContent', () => {
  it('observes the actual page frame instead of the fixed background canvas', () => {
    const pageFrame = {} as HTMLElement;
    const root = { querySelector: vi.fn(() => pageFrame) } as unknown as HTMLElement;

    expect(getAdminScrollContent(root, {} as HTMLElement)).toBe(pageFrame);
    expect(root.querySelector).toHaveBeenCalledWith('.admin-page-frame');
  });

  it('falls back to the scroll root and then the document element', () => {
    const root = { querySelector: vi.fn(() => null) } as unknown as HTMLElement;
    const documentElement = {} as HTMLElement;

    expect(getAdminScrollContent(root, documentElement)).toBe(root);
    expect(getAdminScrollContent(null, documentElement)).toBe(documentElement);
  });
});
