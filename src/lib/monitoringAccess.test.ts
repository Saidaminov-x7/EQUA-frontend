import { describe, expect, it } from 'vitest';
import { hasMonitoringAccess } from './monitoringAccess';

describe('monitoring role access', () => {
  it.each(['ADMIN', 'SUPER_ADMIN'])('allows %s', (role) => {
    expect(hasMonitoringAccess(role)).toBe(true);
  });

  it.each(['SUPPORT', 'MODERATOR', null, undefined])('denies %s', (role) => {
    expect(hasMonitoringAccess(role)).toBe(false);
  });
});
