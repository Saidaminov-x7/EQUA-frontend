export function hasMonitoringAccess(adminRole?: string | null): boolean {
  return adminRole === 'ADMIN' || adminRole === 'SUPER_ADMIN';
}
