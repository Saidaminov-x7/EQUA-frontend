import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import Layout from "../components/Layout";
import { Button, Card, EmptyState, Skeleton } from "../components/ui";
import { Alert } from "../components/ui/Alert";
import { getNotificationsApi, markAllNotificationsReadApi, markNotificationReadApi } from "../lib/notificationsApi";

export default function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const activityText = i18n.language.startsWith('ru')
    ? { markingAll: 'Отмечаем уведомления…', markingOne: 'Отмечаем прочитанным…' }
    : i18n.language.startsWith('uz')
      ? { markingAll: 'Bildirishnomalar o‘qilgan deb belgilanyapti…', markingOne: 'O‘qilgan deb belgilanmoqda…' }
      : { markingAll: 'Marking notifications read…', markingOne: 'Marking as read…' };
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const queryKey = ["admin", "notifications"];
  const notificationsQuery = useQuery({ queryKey, queryFn: getNotificationsApi });
  const markRead = useMutation({
    mutationFn: markNotificationReadApi,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: () => toast.error(t("header.notificationError")),
  });
  const markAll = useMutation({
    mutationFn: markAllNotificationsReadApi,
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
    onError: () => toast.error(t("header.notificationError")),
  });
  const locale = i18n.language.startsWith("en") ? "en-US" : i18n.language.startsWith("uz") ? "uz-UZ" : "ru-RU";

  return (
    <Layout title={t("header.notifications")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-muted">EQUA · {t("header.notifications")}</p>
          <h1 className="text-2xl font-black">{t("header.notifications")}</h1>
          {!notificationsQuery.isLoading && !notificationsQuery.isError && (
            <p className="mt-1 text-sm text-muted">
              {t("header.newNotifications", { count: notificationsQuery.data?.unreadCount ?? 0 })}
            </p>
          )}
        </div>
        {!notificationsQuery.isLoading && !notificationsQuery.isError && (
          <Button
            variant="outline"
            leftIcon={<CheckCheck size={16} />}
            disabled={!notificationsQuery.data?.unreadCount || markAll.isPending}
            loading={markAll.isPending}
            loadingLabel={activityText.markingAll}
            onClick={() => markAll.mutate()}
          >
            {t("header.markAllRead")}
          </Button>
        )}
      </div>
      {notificationsQuery.isLoading ? (
        <Card as="section" padding="none" className="divide-y divide-app overflow-hidden" role="status" aria-busy="true" aria-label={t("header.notifications")}>
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex min-h-24 items-start gap-4 px-4 py-5">
              <Skeleton className="mt-1 h-9 w-9 shrink-0" />
              <div className="min-w-0 flex-1 pt-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-24 shrink-0" />
                </div>
                <Skeleton className="mt-2 h-3 w-4/5" />
              </div>
            </div>
          ))}
        </Card>
      ) : notificationsQuery.isError ? (
        <Card as="section" padding="sm" className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Alert variant="error" className="w-fit max-w-full font-semibold">
            {t("header.notificationError")}
          </Alert>
          <Button variant="outline" leftIcon={<RefreshCw size={16} />} onClick={() => notificationsQuery.refetch()} loading={notificationsQuery.isRefetching} loadingLabel={t('common.loading')} disabled={notificationsQuery.isRefetching}>
            {t("common.refresh")}
          </Button>
        </Card>
      ) : notificationsQuery.data?.items.length ? (
        <Card as="section" padding="none" className="overflow-hidden">
          <ul className="divide-y divide-app">
            {notificationsQuery.data.items.map((item) => (
              <li key={item.id} className="group">
                <Button
                  type="button"
                  disabled={markRead.isPending && markRead.variables === item.id}
                  loading={markRead.isPending && markRead.variables === item.id}
                  aria-label={markRead.isPending && markRead.variables === item.id ? activityText.markingOne : undefined}
                  onClick={() => {
                    if (!item.isRead && !markRead.isPending) markRead.mutate(item.id);
                    if (item.link) navigate(item.link);
                  }}
                  className={`h-auto min-h-24 w-full items-start justify-start whitespace-normal border-0 border-l-2 bg-transparent px-4 py-5 text-left leading-relaxed transition-colors hover:bg-surface-soft focus-visible:bg-surface-soft ${item.isRead ? "border-l-transparent" : "border-l-primary-500 bg-primary-500/[0.04]"}`}
                >
                  <span className={`mt-1.5 flex h-9 w-9 shrink-0 items-center justify-center border border-app ${item.isRead ? "text-muted" : "border-primary-500/30 text-primary-500"}`} aria-hidden="true">
                    <Bell size={16} strokeWidth={1.8} />
                  </span>
                  <span className="min-w-0 flex-1">
                    {markRead.isPending && markRead.variables === item.id && <span role="status" className="sr-only">{activityText.markingOne}</span>}
                    <span className="flex flex-wrap items-start justify-between gap-2">
                      <strong className="text-sm text-app">{item.title}</strong>
                      <time className="text-xs text-muted">{new Date(item.createdAt).toLocaleString(locale)}</time>
                    </span>
                    <span className="mt-1 block text-sm text-muted">{item.message}</span>
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <EmptyState title={t("header.noNotifications")} />
      )}
    </Layout>
  );
}
