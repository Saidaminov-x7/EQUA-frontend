# Admin spacing and alignment audit

Date: 2026-11-26. Source of truth for route coverage: `src/App.tsx`.

## Route inventory

| Route | Page/component | Spacing and surface findings | Standard / status |
|---|---|---|---|
| `/login` | `LoginPage` | Auth layout; inputs use shared field primitives; feature-summary divider is not a card. | Auth composition intentionally remains separate; field primitives are shared. |
| `/setup-admin-2fa` | `AdminTotpSetupPage` | Auth/setup surface uses shared `Container`/`Card`. | Shared surface; no list filters/empty state. |
| `/` | `CommerceDashboardPage` | KPI and publication surfaces use shared `Card`; alert surfaces are role-specific. | Shared Card padding scale. |
| `/products` | `ProductsPage` | Search + country/category/status/source/sort/page-size filters were a rounded, manually padded div; product tiles are content cards. | Filter group now uses `FilterPanel`; empty list uses `EmptyState`; product tile interior remains a distinct content layout. |
| `/products/new` | `ProductsPage` editor | Shared form controls and Card surfaces; modal editor includes fitting-room subpanels. | Shared Card / 44px controls; form-internal grouping remains compact. |
| `/products/edit/:identifier` | `ProductsPage` editor | Same component and surfaces as `/products/new`. | Same standard as editor route. |
| `/categories` | `CategoriesPage` | Category cards use shared Card alias; empty list was plain padded text. | Empty list now uses `EmptyState`; shared Card for categories. |
| `/imports` | `ImportsPage` | Search and multiple selects/date fields share Input/Select; result cards and detail panels have role-specific nested surfaces. | Shared controls; detail subpanels are identified in residual inline-surface inventory. |
| `/orders` | `OrdersPage` | Search/status filter was a Card alias with local `p-4`; empty state includes cart icon. | Filter now `FilterPanel`; shared `EmptyState`; table uses zero-padding Card. |
| `/reviews` | `ReviewsPage` | Filter `<section>` lacked a surrounding filter surface; empty state already shared. | Now `FilterPanel`; shared `EmptyState`. |
| `/finance` | `FinancePage` | Summary cards use shared Card; no search filter or list empty view. | Shared Card defaults. |
| `/commerce/promo-codes` | `CommercePromosPage` | Empty table branch used a standalone paragraph with `p-6`; search/filter is not present. | Empty row now uses shared `EmptyState` with card padding token; usages empty state also shared. |
| `/media` | `MediaLibraryPage` | Empty state already shared; upload/asset controls use shared Card and Input. | Existing shared EmptyState/Card; preview frames are media surfaces. |
| `/users` | `UsersPage` | Filter toolbar used local `p-3`/gap; empty state already shared. | Filter now `FilterPanel`; shared EmptyState. |
| `/users/:id` | `UserProfilePage` | Four tab panels use Card aliases with zero or custom padding according to table/content role. | Shared Card; zero padding retained only for edge-to-edge/table panels. |
| `/audit-log` | `AuditLogPage` | Search/action filters used a styled Card with local padding; empty list already shared. | Filter now `FilterPanel`; shared EmptyState. |
| `/knowledge` | `KnowledgeCenterPage` | Four search/select filters used a Card with local padding; preview surfaces were ad-hoc bordered divs. | Filter now `FilterPanel`; preview panels use shared Card; empty list already shared. |
| `/visual-search/audit` | `VisualSearchAuditPage` | Empty panel used centered `p-10` text and differed from table/list pattern. | Now shared centered `EmptyState`; icon, title, and description use the same center axis. |
| `/notifications` | `NotificationsPage` | Empty state used a centered Card alias; loading/error/list branches used different outer surfaces. | Empty state uses shared centered `EmptyState`; loading, error, and populated states use shared Card surfaces. |
| `/analytics` | `AnalyticsPage` | Charts and KPI surfaces use Card alias; network-error panels had manual borders/padding. | Main metric/chart surfaces are shared; error callouts use the common Card primitive. |
| `/error-logs` | `ErrorLogsPage` | Resolution/severity filter bar had a locally padded Card alias. | Now `FilterPanel`; detail and event rows retain content-specific layout. |
| `/monitoring` | `MonitoringRoute` → `MonitoringPage` | Service and metric surfaces use shared Card. | Shared Card. |
| `/profile` | `ProfilePage` | Profile sections use Card alias; loading panels are fixed-height skeletons. | Shared Card; skeleton geometry retained. |
| `/settings` | redirect | Redirects to `/settings/general`; no page surface. | No spacing surface. |
| `/settings/general` | `GeneralSettingsPage` | Settings groups use shared Card/Input; field gaps use the existing 4px spacing scale. | Shared primitives. |
| `/settings/announcements` | `AnnouncementsPage` | Message editor uses bordered articles and shared controls; empty message-list state already shared. | Shared EmptyState; editor rows are compact form subpanels. |
| `/settings/devices` | `DevicesPage` | Empty states and session cards already shared. | Shared EmptyState/Card. |
| `/settings/staff` | `StaffPage` | Empty table used a centered padded table cell. | Now shared `EmptyState`, with centered icon/title/description inside the table cell. |
| `/settings/admin-security` | `AdminSecurityPage` | Security panel uses shared Card and shared nested Card now. | Shared Card spacing. |
| `/system/health` | `SystemHealthPage` | Summary/status panels use Card alias with some `p-5` overrides. | Shared Card; remaining custom overrides are listed below for future normalization. |
| `/system/security` | `SecurityAccessPage` | Filter grid used local `p-4`; multiple security subpanels contain inline status/data items. | Incident filter now `FilterPanel`; incident empty state shared; data/status subpanels are role-specific. |
| `/system/integrations` | `IntegrationDiagnosticsPage` | Loading/error/empty branches use Card and empty branch was plain Card text. | Empty branch now shared `EmptyState`; diagnostic cards use shared Card. |
| `*` | `NotFoundPage` | Full-page message composition. | Full-page exception; no list/filter surface. |

## Existing spacing values found

The application already defines a 4px base scale in `src/index.css`: `--space-1` through `--space-24` (with the established increments). Before normalization, repeated surface/card padding included `p-0`, `p-2`, `p-3`, `p-3.5`, `p-4`, `p-5`, `p-6`, `p-8`, `p-10`; filter gaps included `gap-2`, `gap-3`, `gap-4`; page sections used `space-y-4` and `space-y-6`. Identical roles did not consistently use identical values.

Added semantic aliases built on the existing scale:

| Role | Token | Value |
|---|---|---:|
| page section gap | `--space-page-section` | 24px |
| standard card padding | `--space-card-padding` | 20px |
| compact card padding | `--space-card-padding-compact` | 12px |
| large card padding | `--space-card-padding-large` | 24px |
| filter panel padding | `--space-filter-padding` | 16px |
| filter control gap | `--space-filter-gap` | 12px |
| empty state padding | `--space-empty-padding` | 20px |

Shared `Input` and `Select` primitives provide 44px controls. `PageFrame` now uses the semantic page-section token. The default/compact/large `Card` variants now use semantic padding tokens. FilterPanel provides common border/background, padding, and grid gap. Table edge-to-edge surfaces retain `padding="none"` intentionally.

## Ad-hoc empty states found

| Page/component | Previous presentation | Current presentation |
|---|---|---|
| CommercePromosPage main table and usage table | plain paragraph with `p-6` / plain muted paragraph | shared centered EmptyState |
| VisualSearchAuditPage | centered `p-10` title+description | shared centered EmptyState |
| CategoriesPage | text in default Card | shared EmptyState |
| ProductsPage | text in default Card | shared EmptyState |
| NotificationsPage | centered text Card | shared centered EmptyState; shared Card skeleton/error/list containers |
| IntegrationDiagnosticsPage | plain text Card | shared EmptyState |
| generic `components/Table/Table` | centered `py-16` block | shared EmptyState |
| StaffPage table | centered `px-6 py-12` table row | shared centered EmptyState inside its table cell |
| OrdersPage, ReviewsPage, AuditLogPage, UsersPage, ImportsPage, MediaLibraryPage, KnowledgeCenterPage, SecurityAccessPage, DevicesPage, AnnouncementsPage | already shared EmptyState | retained and now share the same centered icon/title/description and token padding |

All standard list/card empty states now place an available icon above the title and description on one centered axis. Analytics chart/table inner no-data messages intentionally pass `icon={null}` and `border-0 p-0` so the shared text alignment remains centered without introducing a second card inside an existing chart/table surface.

## Filter panel inventory

| Page | Controls | Previous surface | Current surface |
|---|---|---|---|
| ProductsPage | search, country, category, status, sort, source, page size | manually styled rounded div | FilterPanel |
| OrdersPage | order/customer search, status | Card alias with `p-4` | FilterPanel |
| ReviewsPage | status, rating, verified, search | unframed grid section | FilterPanel |
| UsersPage | search, role, sort | local `p-3` Card | FilterPanel |
| AuditLogPage | free-text search, action | locally padded Card | FilterPanel |
| KnowledgeCenterPage | search, locale, category, status | locally padded Card | FilterPanel |
| SecurityAccessPage incidents | status, category, severity, source | locally padded Card | FilterPanel |
| ErrorLogsPage | resolution tabs, severity | locally padded Card | FilterPanel |

## Surface exceptions / remaining review inventory

Not every bordered element is a content card: table rows/cells, input outlines, media frames, sidebar/header dividers, preview frames, and inline status/error callouts retain their semantic element. The remaining compact/ad-hoc surface candidates identified by source scan are `AnalyticsPage` chart funnel metric tiles; `ImportsPage` normalized attributes, AI suggestions, and import detail panels; `ProductFormModal` upload/AI/error subpanels; `SettingsPage` delivery/provider rows; `SecurityAccessPage` crawler-policy notices, policy preview/history rows, and telemetry rows; `ProductFittingRoomPanel` upload/asset subpanels; plus `AdminPreferences` external-link tile. They are documented as distinct subpanel roles; outer cards/filter panels and empty states use shared primitives. This inventory should be revisited if these elements become reusable content cards rather than form/status/row surfaces.

## Frontend follow-up only

No frontend files were modified. The storefront already has a 4px spacing scale, shared `Container`/`Card`, and catalog filter primitives. Candidate follow-up: standardize visually distinct empty-state implementations in catalog, cart, orders, favorites, compare, shared wishlist, and knowledge pages using a storefront EmptyState component. Keep that work in a separate frontend change.
