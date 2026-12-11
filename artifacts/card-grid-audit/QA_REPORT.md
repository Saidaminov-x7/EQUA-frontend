# Card grid geometry audit

Routes: 29; route/theme/viewport states: 116; Card-rendered TESTED states: 100; NO_CARDS states: 16; NOT_TESTED states: 0.

Geometry rule: compare cards only within a common nearest CSS grid ancestor and with top edges within 3 CSS px. Height variance is recorded, not treated as a defect by itself, because cards may contain intentionally different content. Horizontal overflow is excluded from defects only when the Card itself has computed overflow-x auto/scroll (intentional scroll area).

| Route | Viewport | Theme | Status | Cards | Same-grid-row height variance |
|---|---:|---|---|---:|---|
| / | 375 | light | TESTED | 9 | — |
| /login | 375 | light | TESTED | 1 | — |
| /products/new | 375 | light | NO_CARDS | 0 | — |
| /products/edit/fixture | 375 | light | NO_CARDS | 0 | — |
| /products | 375 | light | TESTED | 1 | — |
| /categories | 375 | light | TESTED | 2 | — |
| /imports | 375 | light | TESTED | 1 | — |
| /orders | 375 | light | TESTED | 1 | — |
| /reviews | 375 | light | TESTED | 1 | — |
| /finance | 375 | light | TESTED | 3 | — |
| /commerce/promo-codes | 375 | light | TESTED | 1 | — |
| /media | 375 | light | NO_CARDS | 0 | — |
| /users | 375 | light | TESTED | 1 | — |
| /users/fixture | 375 | light | TESTED | 2 | — |
| /audit-log | 375 | light | TESTED | 1 | — |
| /knowledge | 375 | light | TESTED | 1 | — |
| /visual-search/audit | 375 | light | TESTED | 1 | — |
| /notifications | 375 | light | TESTED | 1 | — |
| /analytics | 375 | light | TESTED | 13 | — |
| /error-logs | 375 | light | TESTED | 2 | — |
| /profile | 375 | light | TESTED | 4 | — |
| /settings/general | 375 | light | TESTED | 5 | — |
| /settings/announcements | 375 | light | TESTED | 1 | — |
| /settings/devices | 375 | light | TESTED | 1 | — |
| /settings/staff | 375 | light | TESTED | 2 | — |
| /system/health | 375 | light | TESTED | 5 | — |
| /system/security | 375 | light | TESTED | 4 | — |
| /system/integrations | 375 | light | TESTED | 1 | — |
| /not-found-audit | 375 | light | NO_CARDS | 0 | — |
| / | 375 | dark | TESTED | 9 | — |
| /login | 375 | dark | TESTED | 1 | — |
| /products/new | 375 | dark | NO_CARDS | 0 | — |
| /products/edit/fixture | 375 | dark | NO_CARDS | 0 | — |
| /products | 375 | dark | TESTED | 1 | — |
| /categories | 375 | dark | TESTED | 2 | — |
| /imports | 375 | dark | TESTED | 1 | — |
| /orders | 375 | dark | TESTED | 1 | — |
| /reviews | 375 | dark | TESTED | 1 | — |
| /finance | 375 | dark | TESTED | 3 | — |
| /commerce/promo-codes | 375 | dark | TESTED | 1 | — |
| /media | 375 | dark | NO_CARDS | 0 | — |
| /users | 375 | dark | TESTED | 1 | — |
| /users/fixture | 375 | dark | TESTED | 2 | — |
| /audit-log | 375 | dark | TESTED | 1 | — |
| /knowledge | 375 | dark | TESTED | 1 | — |
| /visual-search/audit | 375 | dark | TESTED | 1 | — |
| /notifications | 375 | dark | TESTED | 1 | — |
| /analytics | 375 | dark | TESTED | 13 | — |
| /error-logs | 375 | dark | TESTED | 2 | — |
| /profile | 375 | dark | TESTED | 4 | — |
| /settings/general | 375 | dark | TESTED | 5 | — |
| /settings/announcements | 375 | dark | TESTED | 1 | — |
| /settings/devices | 375 | dark | TESTED | 1 | — |
| /settings/staff | 375 | dark | TESTED | 2 | — |
| /system/health | 375 | dark | TESTED | 5 | — |
| /system/security | 375 | dark | TESTED | 4 | — |
| /system/integrations | 375 | dark | TESTED | 1 | — |
| /not-found-audit | 375 | dark | NO_CARDS | 0 | — |
| / | 1440 | light | TESTED | 9 | — |
| /login | 1440 | light | TESTED | 1 | — |
| /products/new | 1440 | light | NO_CARDS | 0 | — |
| /products/edit/fixture | 1440 | light | NO_CARDS | 0 | — |
| /products | 1440 | light | TESTED | 1 | — |
| /categories | 1440 | light | TESTED | 2 | — |
| /imports | 1440 | light | TESTED | 1 | — |
| /orders | 1440 | light | TESTED | 1 | — |
| /reviews | 1440 | light | TESTED | 1 | — |
| /finance | 1440 | light | TESTED | 3 | — |
| /commerce/promo-codes | 1440 | light | TESTED | 1 | — |
| /media | 1440 | light | NO_CARDS | 0 | — |
| /users | 1440 | light | TESTED | 1 | — |
| /users/fixture | 1440 | light | TESTED | 2 | — |
| /audit-log | 1440 | light | TESTED | 1 | — |
| /knowledge | 1440 | light | TESTED | 1 | — |
| /visual-search/audit | 1440 | light | TESTED | 1 | — |
| /notifications | 1440 | light | TESTED | 1 | — |
| /analytics | 1440 | light | TESTED | 13 | — |
| /error-logs | 1440 | light | TESTED | 2 | — |
| /profile | 1440 | light | TESTED | 4 | — |
| /settings/general | 1440 | light | TESTED | 5 | — |
| /settings/announcements | 1440 | light | TESTED | 1 | — |
| /settings/devices | 1440 | light | TESTED | 1 | — |
| /settings/staff | 1440 | light | TESTED | 2 | — |
| /system/health | 1440 | light | TESTED | 5 | — |
| /system/security | 1440 | light | TESTED | 4 | — |
| /system/integrations | 1440 | light | TESTED | 1 | — |
| /not-found-audit | 1440 | light | NO_CARDS | 0 | — |
| / | 1440 | dark | TESTED | 9 | — |
| /login | 1440 | dark | TESTED | 1 | — |
| /products/new | 1440 | dark | NO_CARDS | 0 | — |
| /products/edit/fixture | 1440 | dark | NO_CARDS | 0 | — |
| /products | 1440 | dark | TESTED | 1 | — |
| /categories | 1440 | dark | TESTED | 2 | — |
| /imports | 1440 | dark | TESTED | 1 | — |
| /orders | 1440 | dark | TESTED | 1 | — |
| /reviews | 1440 | dark | TESTED | 1 | — |
| /finance | 1440 | dark | TESTED | 3 | — |
| /commerce/promo-codes | 1440 | dark | TESTED | 1 | — |
| /media | 1440 | dark | NO_CARDS | 0 | — |
| /users | 1440 | dark | TESTED | 1 | — |
| /users/fixture | 1440 | dark | TESTED | 2 | — |
| /audit-log | 1440 | dark | TESTED | 1 | — |
| /knowledge | 1440 | dark | TESTED | 1 | — |
| /visual-search/audit | 1440 | dark | TESTED | 1 | — |
| /notifications | 1440 | dark | TESTED | 1 | — |
| /analytics | 1440 | dark | TESTED | 13 | — |
| /error-logs | 1440 | dark | TESTED | 2 | — |
| /profile | 1440 | dark | TESTED | 4 | — |
| /settings/general | 1440 | dark | TESTED | 5 | — |
| /settings/announcements | 1440 | dark | TESTED | 1 | — |
| /settings/devices | 1440 | dark | TESTED | 1 | — |
| /settings/staff | 1440 | dark | TESTED | 2 | — |
| /system/health | 1440 | dark | TESTED | 5 | — |
| /system/security | 1440 | dark | TESTED | 4 | — |
| /system/integrations | 1440 | dark | TESTED | 1 | — |
| /not-found-audit | 1440 | dark | NO_CARDS | 0 | — |

## Findings

- No unintentional card or viewport overflow detected in observed Card states.
- `NO_CARDS` means the route loaded but rendered no shared Card primitive in the local fixture. Login and not-found are not counted as grid passes.
- `NOT_TESTED` means authenticated main content did not load or an error boundary was shown.
- Same-grid-row differences are reported with labels/dimensions; nested cards in separate grids are not compared.
