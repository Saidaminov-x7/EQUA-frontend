import type { AdminRoleType } from '../store/authStore';
import type { SecurityIncidentStatus } from './securityIncidentsApi';

export function canManageSecurityIncidents(role?: AdminRoleType | null): boolean {
  return role === 'SUPER_ADMIN';
}

export function getSecurityIncidentStatusOptions(): readonly SecurityIncidentStatus[] {
  return ['OPEN', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE'];
}
