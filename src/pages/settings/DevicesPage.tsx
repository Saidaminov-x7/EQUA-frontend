import { PageFrame } from '../../components/ui/PageFrame';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Clock3, RefreshCw, Trash2 } from 'lucide-react';
import Layout from '../../components/Layout';
import { Button, Card, ConfirmDialog, EmptyState } from '../../components/ui';
import {
  getAdminDeviceSessionsApi,
  getAuthSessionsApi,
  logoutApi,
  revokeAdminDeviceSessionApi,
  revokeAuthSessionApi,
  type AuthSession,
} from '../../lib/authApi';
import { useAuthStore } from '../../store/authStore';
import { useTranslation } from 'react-i18next';
import { formatDeviceDate, getDeviceInfo } from '../../lib/deviceInfo';
import {
  ACTIVE_SESSIONS_QUERY_OPTIONS,
  confirmSessionRevocation,
  finishSessionRevocation,
  getSessionRevokeButtonState,
} from '../../lib/sessionRevocationFlow';

const copy = {
  ru: {
    title: 'Устройства', subtitle: 'Активные устройства и сеансы, подключённые к вашей учётной записи.',
    adminSubtitle: 'Активные устройства и сеансы вашей учётной записи.', account: 'Аккаунт',
    security: 'Каждая строка — отдельный сеанс входа. При отзыве доступ на выбранном устройстве завершится.',
    current: 'Это устройство', revoke: 'Завершить сеанс', revokeCurrent: 'Выйти с этого устройства',
    confirmTitle: 'Завершить сеанс?', confirm: 'Вы уверены, что хотите завершить сеанс на устройстве',
    currentConfirm: 'Это текущая сессия панели. После отзыва вы выйдете из админ-панели.',
    cancel: 'Отмена', confirmAction: 'Завершить сеанс', revoking: 'Завершаем…',
    revoked: 'Сеанс устройства завершён', currentRevoked: 'Текущий сеанс завершён. Войдите снова.',
    loadError: 'Не удалось загрузить устройства', revokeError: 'Не удалось завершить сеанс',
    emptyTitle: 'Нет активных устройств', emptyDescription: 'Активные сеансы появятся здесь после входа в панель.',
    loading: 'Загружаем устройства…', retry: 'Повторить', lastSeen: 'Последняя активность',
    refresh: 'Обновить', refreshing: 'Обновляем…',
    expires: 'Сеанс истекает', unknownDevice: 'Неизвестное устройство', unknownBrowser: 'Браузер не определён',
    ip: 'IP-адрес',
  },
  en: {
    title: 'Devices', subtitle: 'Active devices and sessions connected to your account.',
    adminSubtitle: 'Active devices and sessions for your account.', account: 'Account',
    security: 'Each row is a separate sign-in session. Revoking it ends access on that device.',
    current: 'This device', revoke: 'End session', revokeCurrent: 'Sign out this device',
    confirmTitle: 'End this session?', confirm: 'Are you sure you want to end the session on',
    currentConfirm: 'This is the current admin panel session. Revoking it will sign you out.',
    cancel: 'Cancel', confirmAction: 'End session', revoking: 'Ending…',
    revoked: 'Device session ended', currentRevoked: 'Current session ended. Sign in again.',
    loadError: 'Could not load devices', revokeError: 'Could not end the session',
    emptyTitle: 'No active devices', emptyDescription: 'Active sessions will appear here after signing in.',
    loading: 'Loading devices…', retry: 'Retry', lastSeen: 'Last active',
    refresh: 'Refresh', refreshing: 'Refreshing…',
    expires: 'Session expires', unknownDevice: 'Unknown device', unknownBrowser: 'Unknown browser',
    ip: 'IP address',
  },
  uz: {
    title: 'Qurilmalar', subtitle: 'Hisobingizga ulangan faol qurilmalar va seanslar.',
    adminSubtitle: 'Hisobingizdagi faol qurilmalar va seanslar.', account: 'Hisob',
    security: 'Har bir qator alohida kirish seansidir. Bekor qilinganda, shu qurilmadagi kirish tugaydi.',
    current: 'Bu qurilma', revoke: 'Seansni tugatish', revokeCurrent: 'Bu qurilmadan chiqish',
    confirmTitle: 'Seans tugatilsinmi?', confirm: 'Quyidagi qurilmadagi seansni tugatishni xohlaysizmi:',
    currentConfirm: 'Bu joriy boshqaruv paneli seansi. Bekor qilsangiz, tizimdan chiqasiz.',
    cancel: 'Bekor qilish', confirmAction: 'Seansni tugatish', revoking: 'Tugatilmoqda…',
    revoked: 'Qurilma seansi tugatildi', currentRevoked: 'Joriy seans tugatildi. Qayta kiring.',
    loadError: 'Qurilmalarni yuklab bo‘lmadi', revokeError: 'Seansni tugatib bo‘lmadi',
    emptyTitle: 'Faol qurilmalar yo‘q', emptyDescription: 'Panelga kirganingizdan so‘ng faol seanslar shu yerda ko‘rinadi.',
    loading: 'Qurilmalar yuklanmoqda…', retry: 'Qayta urinish', lastSeen: 'Oxirgi faollik',
    refresh: 'Yangilash', refreshing: 'Yangilanmoqda…',
    expires: 'Seans tugash vaqti', unknownDevice: 'Noma’lum qurilma', unknownBrowser: 'Brauzer noma’lum',
    ip: 'IP manzil',
  },
} as const;

function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response;
    if (typeof response?.data?.message === 'string' && response.data.message.trim()) return response.data.message;
  }
  return fallback;
}

export default function DevicesPage() {
  const { i18n } = useTranslation();
  const language = i18n.language.startsWith('en') ? 'en' : i18n.language.startsWith('uz') ? 'uz' : 'ru';
  const text = copy[language];
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.user);
  const isSuperAdmin = currentUser?.adminRole === 'SUPER_ADMIN';
  const [selectedSession, setSelectedSession] = useState<AuthSession | null>(null);
  const sessionsQuery = useQuery({
    queryKey: ['auth', 'sessions', isSuperAdmin ? 'admin-panel' : currentUser?.id],
    queryFn: () => isSuperAdmin ? getAdminDeviceSessionsApi() : getAuthSessionsApi(),
    ...ACTIVE_SESSIONS_QUERY_OPTIONS,
  });
  const revokeMutation = useMutation({
    mutationFn: (sessionId: string) => isSuperAdmin
      ? revokeAdminDeviceSessionApi(sessionId)
      : revokeAuthSessionApi(sessionId),
    onSuccess: async (result) => {
      setSelectedSession(null);
      await finishSessionRevocation(result.current, {
        invalidateSessions: () => queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] }),
        logout: logoutApi,
        clearAuth: () => useAuthStore.getState().logout(),
        navigateToLogin: () => navigate('/login', { replace: true }),
        showOtherSessionSuccess: () => toast.success(text.revoked),
        showCurrentSessionSuccess: () => toast.success(text.currentRevoked),
      });
    },
    onError: (error) => toast.error(apiErrorMessage(error, text.revokeError)),
  });

  const selectedDevice = selectedSession
    ? getDeviceInfo(selectedSession.userAgent)
    : null;
  const selectedOwner = selectedSession?.user?.email;
  const selectedName = selectedSession && selectedDevice
    ? [selectedDevice.browser, selectedDevice.os, selectedOwner].filter(Boolean).join(' · ') || text.unknownDevice
    : '';

  return (
    <Layout title={text.title}>
      <PageFrame className="w-full  pb-12">
        <Card
          title={text.title}
          description={isSuperAdmin ? text.adminSubtitle : text.subtitle}
          headerAction={(
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={sessionsQuery.isFetching}
              loadingLabel={text.refreshing}
              leftIcon={!sessionsQuery.isFetching ? <RefreshCw size={15} /> : undefined}
              onClick={() => void sessionsQuery.refetch()}
              className="w-full sm:w-auto"
            >
              {text.refresh}
            </Button>
          )}
        >
          <div className="flex items-start gap-3 text-sm text-muted">
            <span className="mt-0.5 text-primary-500" aria-hidden="true"><Clock3 size={18} /></span>
            <p>{text.security}</p>
          </div>
        </Card>

        {sessionsQuery.isLoading ? (
          <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted" role="status">
            <RefreshCw className="admin-spinner-icon size-4 animate-spin" aria-hidden="true" />{text.loading}
          </div>
        ) : sessionsQuery.isError ? (
          <EmptyState
            title={text.loadError}
            description={apiErrorMessage(sessionsQuery.error, text.loadError)}
            actionLabel={text.retry}
            actionIcon={<RefreshCw size={16} />}
            onAction={() => void sessionsQuery.refetch()}
          />
        ) : !sessionsQuery.data?.length ? (
          <EmptyState title={text.emptyTitle} description={text.emptyDescription} />
        ) : (
          <div className="space-y-3" aria-label={text.title}>
            {sessionsQuery.data.map((session) => {
              const device = getDeviceInfo(session.userAgent);
              const DeviceIcon = device.Icon;
              const deviceName = [device.browser, device.os].filter(Boolean).join(' · ') || text.unknownDevice;
              const buttonState = getSessionRevokeButtonState(revokeMutation.isPending, revokeMutation.variables, session.id);
              return (
                <Card key={session.id} padding="sm" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center border border-app bg-app text-muted" aria-hidden="true">
                      <DeviceIcon size={20} strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-sm font-semibold text-app">{deviceName}</h2>
                        {session.current && <span className="border border-app bg-app px-2 py-0.5 text-[11px] font-semibold text-app">{text.current}</span>}
                      </div>
                      <p className="text-xs text-muted">{session.userAgent || text.unknownBrowser}</p>
                      {session.user && (
                        <p className="text-xs text-muted">
                          {text.account}: {session.user.name} · {session.user.email} · {session.user.adminRole || session.user.role}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                        <span>{text.lastSeen}: {formatDeviceDate(session.lastSeenAt, language)}</span>
                        <span>{text.expires}: {formatDeviceDate(session.expiresAt, language)}</span>
                        {session.ipAddress && <span>{text.ip}: {session.ipAddress}</span>}
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={buttonState.disabled}
                    loading={buttonState.loading}
                    loadingLabel={text.revoking}
                    leftIcon={!buttonState.loading ? <Trash2 size={15} /> : undefined}
                    onClick={() => setSelectedSession(session)}
                    className="w-full shrink-0 sm:w-auto"
                  >
                    {session.current ? text.revokeCurrent : text.revoke}
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </PageFrame>

      <ConfirmDialog
        isOpen={!!selectedSession}
        onClose={() => { if (!revokeMutation.isPending) setSelectedSession(null); }}
        onConfirm={() => confirmSessionRevocation(selectedSession, revokeMutation.isPending, (sessionId) => revokeMutation.mutate(sessionId))}
        title={text.confirmTitle}
        message={selectedSession?.current
          ? text.currentConfirm
          : <>{text.confirm} <strong className="text-app">{selectedName}</strong>?</>}
        confirmLabel={text.confirmAction}
        cancelLabel={text.cancel}
        loading={revokeMutation.isPending}
      />
    </Layout>
  );
}
