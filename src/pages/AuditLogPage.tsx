import { PageFrame } from '../components/ui/PageFrame';
import { Table as SharedTable } from '../components/ui/Table';
// src/pages/AuditLogPage.tsx
// Страница журнала действий (Audit Log) для мониторинга событий безопасности и действий администраторов

import React, { useState, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { ru, enUS } from 'date-fns/locale';
import { ShieldCheck, RotateCcw, Search, Activity, User as UserIcon, Info, Trash2 } from 'lucide-react';
import Layout from '../components/Layout';
import { Card, Badge, Skeleton, EmptyState, Pagination, Input, Select, Button, Modal, FilterPanel } from '../components/ui';
import { clearAuditLogsApi, getAuditLogsApi, type AuditLogItem } from '../lib/auditLogApi';
import { useDebounce } from '../hooks/useDebounce';

export const AuditLogPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selectedMeta, setSelectedMeta] = useState<{ action: string; meta: Record<string, unknown> } | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const clearInFlight = useRef(false);

  const ACTION_LABELS: Record<string, { label: string; variant: 'success' | 'warning' | 'danger' | 'info' | 'primary' | 'neutral' }> = {
    SECURITY_DENIED: { label: t('auditLog.actions.securityDenied', 'Отказ в доступе (401/403)'), variant: 'danger' },
    USER_BLOCKED: { label: t('auditLog.actions.userBlocked', 'Пользователь заблокирован'), variant: 'danger' },
    USER_UNBLOCKED: { label: t('auditLog.actions.userUnblocked', 'Пользователь разблокирован'), variant: 'success' },
    USER_ROLE_CHANGED: { label: t('auditLog.actions.userRoleChanged', 'Изменена роль пользователя'), variant: 'warning' },
    SETTINGS_UPDATED: { label: t('auditLog.actions.settingsUpdated', 'Настройки сайта обновлены'), variant: 'primary' },
    THEME_SETTINGS_UPDATED: { label: t('auditLog.actions.themeSettingsUpdated', 'Дизайн-токены обновлены'), variant: 'primary' },
    SITE_LOGO_UPLOADED: { label: t('auditLog.actions.siteLogoUploaded', 'Логотип обновлён'), variant: 'info' },
    SITE_LOGO_REMOVED: { label: t('auditLog.actions.siteLogoRemoved', 'Логотип удалён'), variant: 'warning' },
    ADMIN_PASSWORD_CHANGED: { label: t('auditLog.actions.adminPasswordChanged', 'Смена пароля администратора'), variant: 'warning' },
    ADMIN_PROFILE_UPDATED: { label: t('auditLog.actions.adminProfileUpdated', 'Профиль администратора обновлён'), variant: 'info' },
  };

  const ACTION_FILTER_OPTIONS = [
    { value: '', label: t('common.all', 'Все действия') },
    { value: 'SECURITY_DENIED', label: t('auditLog.actions.securityDenied', 'Отказы в доступе (401/403)') },
    { value: 'USER_BLOCKED', label: t('auditLog.actions.userBlocked', 'Блокировки пользователей') },
    { value: 'USER_UNBLOCKED', label: t('auditLog.actions.userUnblocked', 'Разблокировки пользователей') },
    { value: 'SETTINGS_UPDATED', label: t('auditLog.actions.settingsUpdated', 'Изменения настроек') },
    { value: 'THEME_SETTINGS_UPDATED', label: t('auditLog.actions.themeSettingsUpdated', 'Обновление темы') },
  ];

  const { data: logs = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['admin', 'audit-logs'],
    queryFn: () => getAuditLogsApi(),
  });

  const filteredLogs = useMemo(() => {
    return logs.filter((log: AuditLogItem) => {
      if (actionFilter && log.action !== actionFilter) return false;
      if (!debouncedSearch.trim()) return true;
      const q = debouncedSearch.toLowerCase();
      const userName = log.user?.name?.toLowerCase() || '';
      const userEmail = log.user?.email?.toLowerCase() || '';
      const action = log.action?.toLowerCase() || '';
      const resource = log.resource?.toLowerCase() || '';
      const resourceId = log.resourceId?.toLowerCase() || '';
      return (
        userName.includes(q) ||
        userEmail.includes(q) ||
        action.includes(q) ||
        resource.includes(q) ||
        resourceId.includes(q)
      );
    });
  }, [logs, actionFilter, debouncedSearch]);

  const totalItems = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedLogs = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, page, pageSize]);

  const getActionBadge = (action: string) => {
    const meta = ACTION_LABELS[action] || { label: action, variant: 'neutral' as const };
    return (
      <Badge variant={meta.variant} size="sm">
        {meta.label}
      </Badge>
    );
  };

  const currentLocale = i18n.language === 'en' ? enUS : ru;

  return (
    <Layout title={t('auditLog.title', 'Журнал действий')}>
      <PageFrame className="pb-12">
        {/* Заголовок страницы */}
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-app tracking-tight flex items-center gap-2">
              <Activity className="text-[var(--color-primary)]" size={24} />
              {t('auditLog.title', 'Журнал действий и безопасности')}
            </h1>
            <p className="text-sm text-muted mt-1">
              {t('auditLog.subtitle', 'Аудит всех изменений, модераторских решений и событий безопасности')}
            </p>
          </div>
          <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto">
            <Button
              variant="danger"
              size="sm"
              onClick={async () => {
                if (clearInFlight.current) return;
                if (window.confirm(t('auditLog.clearConfirm', 'Очистить журнал действий? Это действие необратимо.'))) {
                  clearInFlight.current = true;
                  setIsClearing(true);
                  try {
                    await clearAuditLogsApi();
                    await refetch();
                  } finally {
                    clearInFlight.current = false;
                    setIsClearing(false);
                  }
                }
              }}
              loading={isClearing}
              loadingLabel={t('auditLog.clearing', 'Очищаем журнал…')}
              disabled={isClearing}
              leftIcon={<Trash2 size={14} />}
            >
              {t('auditLog.clearButton', 'Очистить журнал')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              loading={isRefetching}
              loadingLabel={t('auditLog.refreshing', 'Обновляем журнал…')}
              leftIcon={<RotateCcw size={14} />}
            >
              {t('common.refresh', 'Обновить')}
            </Button>
          </div>
        </div>

        {/* Фильтры */}
<FilterPanel className="min-w-0 sm:grid-cols-2">
          <div className="grid min-w-0 grid-cols-1 items-end gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <Input
                label={t('auditLog.searchPlaceholder', 'Поиск по пользователю, ресурсу или ID...')}
                value={searchInput}
                clearable
                onClear={() => {
                  setSearchInput('');
                  setPage(1);
                }}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                leftIcon={<Search size={16} />}
              />
            </div>
            <div className="min-w-0">
              <Select
                label={t('auditLog.actionFilter', 'Фильтр по действию')}
                options={ACTION_FILTER_OPTIONS}
                value={actionFilter}
                onChange={(val) => {
                  setActionFilter(val);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </FilterPanel>

        {/* Список логов */}
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck size={36} />}
            title={t('common.noData', 'Записей не найдено')}
            description={debouncedSearch || actionFilter ? t('auditLog.noResultsFilter', 'Попробуйте изменить параметры поиска или фильтр') : t('auditLog.emptyLog', 'Журнал действий пока пуст')}
          />
        ) : (
          <Card className="overflow-hidden border-app bg-surface p-0 shadow-xs">
            <div className="overflow-x-auto">
              <SharedTable className="w-full min-w-[900px] table-fixed border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-app bg-surface-soft text-muted font-semibold uppercase tracking-wider">
                    <th className="py-3.5 px-4">{t('auditLog.actor', 'Инициатор')}</th>
                    <th className="py-3.5 px-4">{t('auditLog.action', 'Действие')}</th>
                    <th className="py-3.5 px-4">{t('auditLog.resource', 'Объект / Ресурс')}</th>
                    <th className="py-3.5 px-4">{t('auditLog.details', 'Детали')}</th>
                    <th className="py-3.5 px-4 text-right">{t('auditLog.timestamp', 'Время')}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLogs.map((log: AuditLogItem) => (
                    <tr
                      key={log.id}
                      className="border-b border-app transition-colors hover:bg-surface-soft"
                    >
                      {/* Кто */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-app bg-surface-soft text-muted text-xs font-bold">
                            {log.user?.name?.[0]?.toUpperCase() || <UserIcon size={12} />}
                          </div>
                          <div>
                            <div className="font-semibold text-app">
                              {log.user?.name || (log.action === 'SECURITY_DENIED' ? t('auditLog.unauthorizedRequest', 'Неавторизованный запрос') : t('auditLog.system', 'Система'))}
                            </div>
                            {log.user?.email && (
                              <div className="text-[11px] text-muted">{log.user.email}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Действие */}
                      <td className="py-3 px-4">
                        {getActionBadge(log.action)}
                      </td>

                      {/* Объект / Ресурс */}
                      <td className="py-3 px-4">
                        <div className="text-app font-medium">
                          {log.resource || '—'}
                        </div>
                        {log.resourceId && (
                          <div className="text-[11px] text-muted font-mono truncate max-w-[200px]" title={log.resourceId}>
                            ID: {log.resourceId}
                          </div>
                        )}
                      </td>

                      {/* Детали */}
                      <td className="py-3 px-4">
                        {log.meta && Object.keys(log.meta).length > 0 ? (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setSelectedMeta({ action: log.action, meta: log.meta! })}
                            className="inline-flex max-w-full items-center gap-1 whitespace-nowrap text-[11px] font-medium !text-[var(--color-text)] hover:underline cursor-pointer"
                          >
                            <Info size={12} /> {t('common.details', 'Детали')}
                          </Button>
                        ) : (
                          <span className="text-muted text-[11px]">—</span>
                        )}
                      </td>

                      {/* Когда */}
                      <td className="py-3 px-4 text-right whitespace-nowrap text-muted">
                        <div className="font-medium text-app">
                          {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true, locale: currentLocale })}
                        </div>
                        <div className="text-[11px]">
                          {new Date(log.timestamp).toLocaleString(i18n.language?.startsWith('en') ? 'en-US' : 'ru-RU')}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </SharedTable>
            </div>

            {/* Пагинация */}
            <div className="p-4 border-t border-app">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                totalItems={totalItems}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPage(1);
                }}
              />
            </div>
          </Card>
        )}

        {/* Модалка с JSON деталями */}
        <Modal
          isOpen={!!selectedMeta}
          onClose={() => setSelectedMeta(null)}
          title={`${t('auditLog.details', 'Детали действия')}: ${selectedMeta?.action || ''}`}
        >
          <div className="p-4">
            <pre className="p-3.5 rounded-xl bg-surface text-app text-xs font-mono overflow-x-auto max-h-96 border border-app">
              {JSON.stringify(selectedMeta?.meta, null, 2)}
            </pre>
          </div>
        </Modal>
      </PageFrame>
    </Layout>
  );
};

export default AuditLogPage;
