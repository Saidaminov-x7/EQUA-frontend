import { describe, expect, it } from 'vitest';
import { hasAdminAccess } from './useAuth';

describe('hasAdminAccess', () => {
  it.each(['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'SUPPORT'])('allows configured admin role %s', (adminRole) => {
    expect(hasAdminAccess({ adminRole })).toBe(true);
  });

  it.each([undefined, null, '', 'BUYER', 'super_admin', 'OWNER'])('rejects unknown or missing role %s', (adminRole) => {
    expect(hasAdminAccess({ adminRole })).toBe(false);
  });

  it('allows explicit ADMIN user role', () => {
    expect(hasAdminAccess({ role: 'ADMIN' })).toBe(true);
  });
});
