export function getAdminScrollContent(
  adminScrollRoot: HTMLElement | null,
  documentElement: HTMLElement,
) {
  return adminScrollRoot?.querySelector<HTMLElement>('.admin-page-frame')
    ?? adminScrollRoot
    ?? documentElement;
}
