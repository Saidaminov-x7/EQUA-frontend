import { PageFrame } from '../../components/ui/PageFrame';
import { Card as SurfaceCard } from '../../components/ui/Card';
// src/pages/system/SystemHealthPage.tsx
import React from 'react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import Layout from '../../components/Layout';
import { getSystemHealthApi } from '../../lib/extendedAdminApi';
import { Activity, Database, Cpu, RefreshCw, CheckCircle2, AlertTriangle, Server } from 'lucide-react';

const SystemHealthPage: React.FC = () => {
  const { t } = useTranslation();
  const { data, refetch, isFetching, isLoading, isError } = useQuery({
    queryKey: ['admin', 'system-health'],
    queryFn: getSystemHealthApi,
    refetchInterval: 10000,
  });

  const formatUptime = (seconds: number) => {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${d}${t('system.unitDay', 'д')} ${h}${t('system.unitHour', 'ч')} ${m}${t('system.unitMin', 'м')}`;
  };
  const isServiceHealthy = (status?: string) => ['UP', 'OK'].includes(status?.toUpperCase() ?? '');

  return (
    <Layout title={t('system.healthTitle', 'Мониторинг здоровья инфраструктуры')}>
      <PageFrame className="pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-muted">
            {t('system.healthSubtitle', 'Статус критических сервисов бэкенда, latency базы данных PostgreSQL, Redis и потребление оперативной памяти.')}
          </p>
          <Button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            loading={isFetching}
            loadingLabel={t('common.loading', 'Загрузка...')}
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw size={16} className={isFetching ? 'admin-spinner-icon animate-spin' : ''} /> {t('common.refresh', 'Обновить')}
          </Button>
        </div>

        {isError && (
          <SurfaceCard role="alert" className="flex flex-wrap items-center justify-between gap-3 text-red-500">
            <p>{t('system.healthError', 'Не удалось получить состояние сервисов. Проверьте соединение с API и повторите обновление.')}</p>
            <Button type="button" variant="outline" onClick={() => void refetch()} loading={isFetching} loadingLabel={t('common.loading', 'Загрузка...')} disabled={isFetching}>
              <RefreshCw size={16} />{t('common.refresh', 'Обновить')}
            </Button>
          </SurfaceCard>
        )}

        {isLoading && !data ? (
          <div role="status" aria-label={t('common.loading', 'Загрузка...')} aria-busy="true" className="space-y-4">
            <SurfaceCard className="flex min-h-28 items-center gap-4">
              <div className="h-12 w-12 shrink-0 animate-pulse bg-[var(--color-surface-soft)]" />
              <div className="min-w-0 flex-1 space-y-3"><div className="h-4 w-40 animate-pulse bg-[var(--color-surface-soft)]" /><div className="h-6 w-64 max-w-full animate-pulse bg-[var(--color-surface-soft)]" /></div>
              <div className="hidden h-8 w-24 animate-pulse bg-[var(--color-surface-soft)] sm:block" />
            </SurfaceCard>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((item) => (
                <SurfaceCard key={item} className="min-h-44 space-y-4">
                  <div className="flex justify-between"><div className="h-4 w-28 animate-pulse bg-[var(--color-surface-soft)]" /><div className="h-5 w-14 animate-pulse bg-[var(--color-surface-soft)]" /></div>
                  <div className="h-7 w-32 animate-pulse bg-[var(--color-surface-soft)]" />
                  <div className="h-3 w-full animate-pulse bg-[var(--color-surface-soft)]" />
                </SurfaceCard>
              ))}
            </div>
          </div>
        ) : null}

        {isError && !data ? null : data ? (
        <>

        {/* Общий статус */}
        <SurfaceCard className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div
              className={`flex h-12 w-12 items-center justify-center ${
                data?.status === 'HEALTHY'
                  ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50'
                  : 'bg-[var(--color-surface-soft)] text-app'
              }`}
            >
              {data?.status === 'HEALTHY' ? <CheckCircle2 size={28} /> : <AlertTriangle size={28} />}
            </div>
            <div>
              <div className="text-sm text-muted">{t('system.serverStatus', 'Общее состояние системы')}</div>
              <div className="text-xl font-bold text-app">
                {data?.status === 'HEALTHY'
                  ? t('system.statusHealthy', 'Все системы работают штатно')
                  : t('system.statusDegraded', 'Обнаружена деградация сервисов')}
              </div>
            </div>
          </div>
          <div className="self-end text-right sm:self-auto">
            <div className="text-xs text-muted">{t('system.uptime', 'Аптайм сервера')}</div>
            <div className="whitespace-nowrap text-right text-lg font-mono font-bold text-primary-600 dark:text-primary-400">
              {data ? formatUptime(data.uptimeSeconds) : '...'}
            </div>
          </div>
        </SurfaceCard>

        {/* Компоненты */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <SurfaceCard className="space-y-3">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold uppercase flex items-center gap-1.5">
                <Server size={16} className="text-emerald-500" /> Backend API
              </span>
              <Badge variant={isServiceHealthy(data?.backend.status) ? 'success' : 'danger'} size="sm">
                {data?.backend.status ?? 'DOWN'}
              </Badge>
            </div>
            <div className="text-2xl font-mono font-bold text-app">{data?.backend.latencyMs ?? 0} ms</div>
            <div className="text-xs text-muted">{t('system.backendDesc', 'Время выполнения серверной проверки')}</div>
          </SurfaceCard>

          {/* PostgreSQL */}
          <SurfaceCard className="space-y-3">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold uppercase flex items-center gap-1.5">
                <Database size={16} className="text-blue-500" /> PostgreSQL
              </span>
              <Badge variant={isServiceHealthy(data?.database.status) ? 'success' : 'danger'} size="sm">
                {data?.database.status ?? 'DOWN'}
              </Badge>
            </div>
            <div className="text-2xl font-mono font-bold text-app">
              {data?.database.latencyMs ?? 0} ms
            </div>
            <div className="text-xs text-muted">{t('system.databaseDesc', 'Задержка ping-запроса к БД')}</div>
          </SurfaceCard>

          {/* Redis */}
          <SurfaceCard className="space-y-3">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold uppercase flex items-center gap-1.5">
                <Activity size={16} className="text-rose-500" /> Redis Cache
              </span>
              <Badge variant={isServiceHealthy(data?.redis.status) ? 'success' : 'danger'} size="sm">
                {data?.redis.status ?? 'DOWN'}
              </Badge>
            </div>
            <div className="text-2xl font-mono font-bold text-app">
              {data?.redis.latencyMs ?? 0} ms
            </div>
            <div className="text-xs text-muted">{t('system.redisDesc', 'Задержка ответа кэша и очереди')}</div>
          </SurfaceCard>

          {/* Node.js Memory */}
          <SurfaceCard className="space-y-3">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-semibold uppercase flex items-center gap-1.5">
                <Cpu size={16} className="text-primary-500" /> {t('system.nodeMemory', 'Память Node.js')}
              </span>
              <span className="text-xs font-mono text-muted">{data?.nodeVersion}</span>
            </div>
            <div className="text-2xl font-mono font-bold text-app">
              {data?.memory.heapUsedMb ?? 0} / {data?.memory.heapTotalMb ?? 0} MB
            </div>
            <div className="text-xs text-muted">RSS: {data?.memory.rssMb ?? 0} MB</div>
            <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-white/10">
              <div
                className={`h-full rounded-full ${(data?.memory.heapUsagePercent ?? 0) > 85 ? 'bg-rose-500' : (data?.memory.heapUsagePercent ?? 0) > 70 ? 'bg-primary-500' : 'bg-emerald-500'}`}
                style={{ width: `${Math.min(data?.memory.heapUsagePercent ?? 0, 100)}%` }}
              />
            </div>
            <div className="text-xs text-muted">
              {t('system.heapUsed', 'Использовано heap')}: {data?.memory.heapUsagePercent ?? 0}%
            </div>
          </SurfaceCard>
        </div>
        </>
        ) : null}
      </PageFrame>
    </Layout>
  );
};

export default SystemHealthPage;
