# Инвентаризация разметки админ-панели

Исходные JSX-элементы в каждом файле после переноса полей и таблиц. Число рядом с именем обозначает количество мест в исходнике.

| Файл | Элементы интерфейса |
|---|---|
| `src/components/Badge/Badge.tsx` | — |
| `src/components/Dropdown/Dropdown.tsx` | Button ×1 |
| `src/components/Dropdown/DropdownItem.tsx` | Button ×1 |
| `src/components/Dropdown/index.tsx` | — |
| `src/components/ErrorBoundary.tsx` | Button ×1 |
| `src/components/Header/Header.tsx` | Button ×1 |
| `src/components/Layout.tsx` | Button ×1, main ×1, Container ×1 |
| `src/components/MetricCard/MetricCard.tsx` | — |
| `src/components/ProtectedRoute.tsx` | FullScreenLoader ×2 |
| `src/components/Sidebar/Sidebar.tsx` | Button ×4, section ×1 |
| `src/components/Table/Table.tsx` | SharedTable ×1 |
| `src/components/ThemeToggle/ThemeToggle.tsx` | IconButton ×1 |
| `src/components/commerce/CountryFlag.tsx` | — |
| `src/components/commerce/FittingAssetPreview.tsx` | IconButton ×2, input ×1 |
| `src/components/security/AdminSecuritySection.tsx` | section ×1, Button ×8, Modal ×1, Input ×4, label ×1, input ×1 |
| `src/components/settings/AdminPreferences.tsx` | Card ×1, Dropdown ×1, Button ×1 |
| `src/pages/AnalyticsPage.tsx` | Layout ×1, Button ×5, Input ×2, section ×1, ResponsiveContainer ×2 |
| `src/pages/AuditLogPage.tsx` | Badge ×1, Layout ×1, Button ×3, Card ×2, Input ×1, Select ×1, Skeleton ×2, EmptyState ×1, SharedTable ×1, Modal ×1 |
| `src/pages/ErrorLogsPage.tsx` | Layout ×1, Button ×8, Select ×1, Badge ×3, Modal ×1 |
| `src/pages/LoginPage.tsx` | Container ×2, Dropdown ×1, Button ×8, section ×2, form ×3, label ×4, SharedInput ×4 |
| `src/pages/MediaLibraryPage.tsx` | Layout ×1, Badge ×2, Button ×15, EmptyState ×1, Modal ×2, Card ×4, ConfirmDialog ×2 |
| `src/pages/NotFoundPage.tsx` | Layout ×1, section ×1 |
| `src/pages/NotificationsPage.tsx` | Layout ×1, Button ×3 |
| `src/pages/ProfilePage.tsx` | Layout ×2, Container ×2, label ×8, input ×1, Button ×3, form ×2, SharedInput ×7 |
| `src/pages/SettingsPage.tsx` | Layout ×1, Button ×6, label ×2, SharedTextarea ×1, input ×1, SharedInput ×2, Select ×1 |
| `src/pages/StaffPage.tsx` | Layout ×1, Container ×1, Badge ×2, Button ×8, Tabs ×1, EmptyState ×2, Card ×1, Modal ×2, form ×1, Input ×6, Select ×2, ConfirmDialog ×1 |
| `src/pages/UserProfilePage.tsx` | Layout ×3, Button ×10, Container ×1, Badge ×2 |
| `src/pages/UsersPage.tsx` | Badge ×5, Layout ×1, Button ×12, Input ×1, Select ×2, EmptyState ×1, SharedTable ×1, Modal ×1, ConfirmDialog ×1 |
| `src/pages/VisualSearchAuditPage.tsx` | Layout ×1, main ×1, Button ×4, Skeleton ×2, Card ×3, SharedTable ×1 |
| `src/pages/analytics/ExportReportsPage.tsx` | Layout ×1, Container ×1, label ×4, input ×1, SharedInput ×2, Button ×1 |
| `src/pages/analytics/TrafficAnalyticsPage.tsx` | Layout ×1, Container ×1, Button ×1, ResponsiveContainer ×1, SharedTable ×1 |
| `src/pages/commerce/CategoriesPage.tsx` | Layout ×1, Button ×8, Modal ×1, form ×1, Input ×5, Select ×1, input ×1 |
| `src/pages/commerce/CommerceDashboardPage.tsx` | Layout ×1, Card ×3, section ×2, Button ×1 |
| `src/pages/commerce/CommercePromosPage.tsx` | Layout ×1, main ×1, Button ×6, form ×1, label ×5, SharedInput ×7, section ×1, SharedTable ×2 |
| `src/pages/commerce/FinancePage.tsx` | Layout ×1 |
| `src/pages/commerce/ImportsPage.tsx` | Layout ×1, Button ×12, Input ×6, Select ×4, EmptyState ×1, Modal ×3, label ×3, input ×2 |
| `src/pages/commerce/OrderTrackingDetails.tsx` | section ×2 |
| `src/pages/commerce/OrdersPage.tsx` | Layout ×1, Input ×1, Select ×2, Button ×6, EmptyState ×1, SharedTable ×1, Modal ×1, section ×4, form ×1, label ×6, SharedInput ×4, SharedTextarea ×1, ConfirmDialog ×1 |
| `src/pages/commerce/ProductFittingRoomPanel.tsx` | section ×2, Select ×4, label ×1, input ×1, Button ×4, Input ×5 |
| `src/pages/commerce/ProductFormModal.tsx` | Dropdown ×1, Button ×20, Modal ×1, form ×1, section ×11, Select ×3, Input ×4, label ×6, input ×5, SharedInput ×2, SharedTextarea ×2, Switch ×2 |
| `src/pages/commerce/ProductRichTextField.tsx` | Button ×1, Input ×1 |
| `src/pages/commerce/ProductsPage.tsx` | Layout ×1, Button ×9, form ×1, Input ×1, Select ×6, ProductFormModal ×1 |
| `src/pages/commerce/ReviewsPage.tsx` | Layout ×1, section ×1, Select ×3, form ×1, Input ×1, Button ×6, EmptyState ×1 |
| `src/pages/commerce/TelegramPublicationPanel.tsx` | section ×1, Button ×3, label ×1, SharedTextarea ×1 |
| `src/pages/knowledge/KnowledgeCenterPage.tsx` | Layout ×1, Button ×18, section ×1, Card ×5, Badge ×2, Select ×7, Input ×5, EmptyState ×1, SharedTable ×1, button ×1 |
| `src/pages/settings/AnnouncementsPage.tsx` | Layout ×1, Button ×6, section ×1, label ×5, Dropdown ×1, Input ×2, input ×2, EmptyState ×1 |
| `src/pages/settings/DevicesPage.tsx` | Layout ×1, Card ×2, Button ×2, EmptyState ×2, ConfirmDialog ×1 |
| `src/pages/settings/GeneralSettingsPage.tsx` | Layout ×1, form ×1, Card ×4, Input ×5, Switch ×3, label ×1, SharedInput ×1, Button ×1 |
| `src/pages/settings/StaffPage.tsx` | Layout ×1, Button ×4, SharedTable ×1, Select ×2, Modal ×1, form ×1, label ×5, SharedInput ×4 |
| `src/pages/system/IntegrationDiagnosticsPage.tsx` | Layout ×1, main ×1 |
| `src/pages/system/SecurityAccessPage.tsx` | Layout ×1, Button ×12, button ×1, Card ×14, VerificationCard ×13, Select ×10, EmptyState ×1, SharedTable ×1, Badge ×9, section ×6, label ×3, input ×2, SharedTextarea ×1 |
| `src/pages/system/SystemHealthPage.tsx` | Layout ×1, Button ×2 |
| `src/pages/system/WebhooksPage.tsx` | Layout ×1, Container ×1, Button ×5, SharedTable ×1, Modal ×1, form ×1, label ×3, SharedInput ×2, Select ×1 |
