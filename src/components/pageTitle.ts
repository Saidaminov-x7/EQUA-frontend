const COMMAND_CENTER_TITLE = 'Command Center';

export function getAdminDocumentTitle(pageTitle?: string): string {
  const normalizedTitle = pageTitle?.trim();
  const title = normalizedTitle?.replace(/^EQUA\s+Command Center$/i, COMMAND_CENTER_TITLE) || COMMAND_CENTER_TITLE;
  return `${title} | EQUA ADMIN`;
}
