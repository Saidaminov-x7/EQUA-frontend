import { describe, expect, it } from 'vitest';
import { ADMIN_TOUCH_SCROLL_OPTIONS } from './adminTouchScrollOptions';

describe('ADMIN_TOUCH_SCROLL_OPTIONS', () => {
  it('smooths touch scrolling with responsive post-swipe settling', () => {
    expect(ADMIN_TOUCH_SCROLL_OPTIONS).toEqual({
      syncTouch: true,
      syncTouchLerp: 0.1,
      touchInertiaExponent: 1.7,
      touchMultiplier: 1.1,
    });
  });
});
