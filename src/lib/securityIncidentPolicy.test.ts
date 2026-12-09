import { describe, expect, it } from 'vitest';
import { canManageSecurityIncidents, getSecurityIncidentStatusOptions } from './securityIncidentPolicy';

describe('security incident UI permissions', () => {
  it('allows status controls only for SUPER_ADMIN', () => {
    expect(canManageSecurityIncidents('SUPER_ADMIN')).toBe(true);
    expect(canManageSecurityIncidents('ADMIN')).toBe(false);
    expect(canManageSecurityIncidents('MODERATOR')).toBe(false);
    expect(canManageSecurityIncidents('SUPPORT')).toBe(false);
    expect(canManageSecurityIncidents(null)).toBe(false);
  });

  it('exposes only the four backend status values', () => {
    expect(getSecurityIncidentStatusOptions()).toEqual(['OPEN', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE']);
  });
});
