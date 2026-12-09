import { describe, expect, it } from 'vitest';
import { formatDeviceDate, getDeviceInfo } from '../../lib/deviceInfo';

describe('device session presentation', () => {
  it.each([
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0', 'Chrome', 'Windows', 'Laptop'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Safari/604.1', 'Safari', 'iOS', 'Smartphone'],
    ['Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Version/17.0 Safari/604.1', 'Safari', 'iOS', 'Tablet'],
    ['Mozilla/5.0 (Linux; Android 13; Pixel C) Chrome/130.0', 'Chrome', 'Android', 'Tablet'],
  ])('identifies browser and device from user agent', (ua, browser, os, iconName) => {
    const result = getDeviceInfo(ua);
    expect(result.browser).toBe(browser);
    expect(result.os).toBe(os);
    expect(result.Icon.displayName || result.Icon.name).toBe(iconName);
  });

  it('uses localized date formatting and handles invalid timestamps', () => {
    expect(formatDeviceDate('not-a-date', 'ru')).toBe('—');
    expect(formatDeviceDate('2026-11-21T10:00:00.000Z', 'en')).toContain('2026');
    expect(formatDeviceDate('2026-11-21T10:00:00.000Z', 'uz')).toContain('2026');
  });
});
