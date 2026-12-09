import { lazy, Suspense, useEffect } from 'react';
import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth, useInitAuth } from './hooks/useAuth';
import { useTheme } from './hooks/useTheme';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import type { AdminRoleType } from './store/authStore';
import { hasMonitoringAccess } from './lib/monitoringAccess';
import { API_ORIGIN_CONFIGURATION_ERROR } from './lib/axios';
import { ApiConfigurationError } from './components/ApiConfigurationError';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const AdminTotpSetupPage = lazy(() => import('./pages/AdminTotpSetupPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const GoalsPage = lazy(() => import('./pages/GoalsPage'));
const TasksPage = lazy(() => import('./pages/TasksPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const HabitsPage = lazy(() => import('./pages/HabitsPage'));
const CalendarPage = lazy(() => import('./pages/CalendarPage'));
const IdeasPage = lazy(() => import('./pages/IdeasPage'));
const TimeTrackerPage = lazy(() => import('./pages/TimeTrackerPage'));
const AIInsightsPage = lazy(() => import('./pages/AIInsightsPage'));
const UsersPage = lazy(() => import('./pages/UsersPage'));
const UserProfilePage = lazy(() => import('./pages/UserProfilePage'));
const StaffPage = lazy(() => import('./pages/settings/StaffPage'));
const AdminSecurityPage = lazy(() => import('./pages/settings/AdminSecurityPage'));
const GeneralSettingsPage = lazy(() => import('./pages/settings/GeneralSettingsPage'));
const DevicesPage = lazy(() => import('./pages/settings/DevicesPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AuditLogPage = lazy(() => import('./pages/AuditLogPage'));
const SystemHealthPage = lazy(() => import('./pages/system/SystemHealthPage'));
const IntegrationDiagnosticsPage = lazy(() => import('./pages/system/IntegrationDiagnosticsPage'));
const MediaLibraryPage = lazy(() => import('./pages/MediaLibraryPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const ErrorLogsPage = lazy(() => import('./pages/ErrorLogsPage'));
const MonitoringPage = lazy(() => import('./pages/MonitoringPage'));
const KnowledgeCenterPage = lazy(() => import('./pages/knowledge/KnowledgeCenterPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

const Guard = ({ children, role, skipTotpGate }: { children: ReactNode; role?: AdminRoleType; skipTotpGate?: boolean }) => <ProtectedRoute requiredAdminRole={role} skipTotpGate={skipTotpGate}>{children}</ProtectedRoute>;

function MonitoringRoute() {
  const { user } = useAuth();
  return hasMonitoringAccess(user?.adminRole) ? <MonitoringPage /> : <NotFoundPage />;
}

function PageLoading() {
  return (
    <div className="flex min-h-48 items-center justify-center text-muted" role="status" aria-label="Loading page">
      <span className="admin-spinner-ring size-8 animate-spin rounded-full border-2" aria-hidden="true" />
    </div>
  );
}

export default function App() {
  if (API_ORIGIN_CONFIGURATION_ERROR) {
    return <ApiConfigurationError reason={API_ORIGIN_CONFIGURATION_ERROR} />;
  }
  return <AdminApp />;
}

function AdminApp() {
  useTheme(); useInitAuth();
  useEffect(() => {
    if (import.meta.env.VITE_SENTRY_DSN) void import('./lib/observability');
  }, []);
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Suspense fallback={<PageLoading />}><LoginPage /></Suspense>} />
        <Route path="/setup-admin-2fa" element={<Guard skipTotpGate><Suspense fallback={<PageLoading />}><AdminTotpSetupPage /></Suspense></Guard>} />
        <Route element={<Guard><Layout persistent><Suspense fallback={<PageLoading />}><Outlet /></Suspense></Layout></Guard>}>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/habits" element={<HabitsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/ideas" element={<IdeasPage />} />
          <Route path="/learning" element={<KnowledgeCenterPage />} />
          <Route path="/time-tracker" element={<TimeTrackerPage />} />
          <Route path="/ai-insights" element={<AIInsightsPage />} />
          <Route path="/media" element={<MediaLibraryPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/:id" element={<UserProfilePage />} />
          <Route path="/audit-log" element={<AuditLogPage />} />
          <Route path="/knowledge" element={<KnowledgeCenterPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/error-logs" element={<ErrorLogsPage />} />
          <Route path="/monitoring" element={<MonitoringRoute />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<Navigate to="/settings/general" replace />} />
          <Route path="/settings/general" element={<GeneralSettingsPage />} />
          <Route path="/settings/devices" element={<DevicesPage />} />
          <Route path="/settings/staff" element={<Guard role="SUPER_ADMIN"><StaffPage /></Guard>} />
          <Route path="/settings/admin-security" element={<Guard role="SUPER_ADMIN"><AdminSecurityPage /></Guard>} />
          <Route path="/system/health" element={<SystemHealthPage />} />
          <Route path="/system/integrations" element={<IntegrationDiagnosticsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
