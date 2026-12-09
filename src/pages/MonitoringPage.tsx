import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { createSortedRowModel, rowSortingFeature, tableFeatures, useTable } from '@tanstack/react-table';
import { Activity, AlertTriangle, CheckCircle2, RefreshCw, Server } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { PageFrame } from '../components/ui/PageFrame';
import { Table } from '../components/ui/Table';
import Layout from '../components/Layout';
import { getBackendMonitoringSnapshot } from '../lib/monitoringApi';
import { getSystemHealthApi } from '../lib/extendedAdminApi';
import { getHttpRequestMetricRows, getHttpRequestP95Bucket } from '../lib/monitoringMetrics';
import { getMonitoringMessages } from '../lib/monitoringMessages';
import { EmptyState } from '../components/ui/EmptyState';
const isAdminSentryConfigured = Boolean(import.meta.env.VITE_SENTRY_DSN);

const metricTableFeatures = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() });
const MonitoringPage = () => {
  const { i18n } = useTranslation();
  const copy = getMonitoringMessages(i18n.language);
  const [metricSearch, setMetricSearch] = useState('');
  const query = useQuery({
    queryKey: ['admin', 'monitoring', 'backend'],
    queryFn: getBackendMonitoringSnapshot,
    refetchInterval: 30_000,
    retry: 1,
  });
  const healthQuery = useQuery({
    queryKey: ['admin', 'monitoring', 'backend-health'],
    queryFn: getSystemHealthApi,
    refetchInterval: 30_000,
    retry: 1,
  });
  const snapshot = query.data;
  const requestCounter = snapshot?.metrics.find((metric) => metric.name === 'equa_http_requests_total');
  const requests = requestCounter?.values.reduce((sum, item) => sum + item.value, 0);
  const errors4xx = requestCounter?.values.filter((item) => Number(item.labels.status_code) >= 400 && Number(item.labels.status_code) < 500).reduce((sum, item) => sum + item.value, 0);
  const errors5xx = requestCounter?.values.filter((item) => Number(item.labels.status_code) >= 500).reduce((sum, item) => sum + item.value, 0);
  const p95Bucket = snapshot ? getHttpRequestP95Bucket(snapshot.metrics) : null;
  const metricRows = useMemo(() => snapshot ? getHttpRequestMetricRows(snapshot.metrics) : [], [snapshot]);
  const filteredMetricRows = useMemo(() => {
    const query = metricSearch.trim().toLocaleLowerCase();
    return query ? metricRows.filter((row) => `${row.metric} ${row.route} ${row.method} ${row.status}`.toLocaleLowerCase().includes(query)) : metricRows;
  }, [metricRows, metricSearch]);
  const metricColumns = useMemo(() => {
    const labels = i18n.language.startsWith('uz')
      ? ['Ko‘rsatkich', 'Yo‘nalish', 'Metod', 'HTTP', 'Soni']
      : i18n.language.startsWith('en') ? ['Metric', 'Route', 'Method', 'HTTP', 'Count'] : ['Метрика', 'Маршрут', 'Метод', 'HTTP', 'Количество'];
    return [
      { accessorKey: 'metric', header: labels[0] },
      { accessorKey: 'route', header: labels[1] },
      { accessorKey: 'method', header: labels[2] },
      { accessorKey: 'status', header: labels[3] },
      { accessorKey: 'count', header: labels[4] },
    ];
  }, [i18n.language]);
  const metricsTable = useTable({ features: metricTableFeatures, columns: metricColumns, data: filteredMetricRows });

  return (
    <Layout title={copy.title}>
      <PageFrame className="pb-12 space-y-5">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-app">{copy.title}</h1>
            <p className="mt-1 text-sm text-muted">{copy.description}</p>
          </div>
          <Button type="button" variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>
            <RefreshCw size={16} className={query.isFetching ? 'admin-spinner-icon animate-spin' : ''} /> {copy.refresh}
          </Button>
        </header>

        {query.isError && <Card role="alert" className="text-red-500">{copy.loadError}</Card>}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(['Frontend', 'Backend', 'Admin Panel'] as const).map((service) => {
            const configured = service === 'Backend' ? Boolean(snapshot) : service === 'Admin Panel' && isAdminSentryConfigured;
            const degraded = service === 'Backend' && snapshot?.status === 'degraded';
            const sourceStatus = service === 'Admin Panel' && configured
              ? copy.configured
              : configured ? (degraded ? copy.degraded : copy.available) : copy.noData;
            return <Card key={service} className="space-y-3" title={<span className="flex items-center gap-2"><Server size={17} />{service}</span>}>
              <div className={`flex items-center gap-2 text-sm font-semibold ${degraded ? 'text-amber-600' : configured ? 'text-emerald-600' : 'text-muted'}`}>
                {degraded ? <AlertTriangle size={16} /> : configured ? <CheckCircle2 size={16} /> : <Activity size={16} />}
                {sourceStatus}
              </div>
              <p className="text-xs text-muted">{service === 'Backend' && snapshot ? `${snapshot.environment} · ${snapshot.release}` : service === 'Admin Panel' && configured ? copy.sentryCaptureConfigured : copy.notConnected}</p>
            </Card>;
          })}
        </div>

        {snapshot && <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              [copy.requests, requests],
              ['HTTP 4xx', errors4xx],
              ['HTTP 5xx', errors5xx],
              ['HTTP p95', p95Bucket === 'above_max' ? '> 10 s' : p95Bucket !== null ? `≤ ${p95Bucket} s*` : undefined],
              ['PostgreSQL', healthQuery.data?.database?.latencyMs !== undefined ? `${healthQuery.data.database.latencyMs} ms` : undefined],
              ['Redis', healthQuery.data?.redis?.latencyMs !== undefined ? `${healthQuery.data.redis.latencyMs} ms` : undefined],
              [copy.memoryRss, healthQuery.data?.memory?.rssMb !== undefined ? `${healthQuery.data.memory.rssMb} MB RSS` : undefined],
              ['Sentry', snapshot.sentry === 'configured' ? copy.configured : copy.notConfigured],
            ].map(([label, value]) => <Card key={String(label)} title={String(label)}><div className="text-2xl font-semibold text-app">{value ?? copy.noData}</div></Card>)}
          </div>
          <Card title={copy.scopeTitle} description={copy.scopeDescription}>
            <p className="text-sm text-muted">{copy.scope}: Backend · {snapshot.scope} · {snapshot.window}</p>
            <p className="mt-1 text-xs text-muted">{copy.updatedAt}: {new Date(snapshot.generatedAt).toLocaleString()}</p>
            <p className="mt-3 text-sm text-muted">{copy.noHistorical}</p>
            <p className="mt-1 text-xs text-muted">{copy.p95Approximation}</p>
          </Card>
          <Card title={copy.metricDetails} description={copy.metricDetailsDescription}>
            <Input
              label={copy.search}
              containerClassName="mb-3 sm:max-w-sm"
              value={metricSearch}
              onChange={(event) => setMetricSearch(event.target.value)}
            />
            <div className="overflow-x-auto">
              <Table className="!min-w-0 table-fixed">
                <thead><tr className="border-b border-app">{metricsTable.getHeaderGroups().map((group) => group.headers.map((header) => <th key={header.id} className={`${header.column.id === 'metric' ? 'hidden sm:table-cell' : ''} px-1 py-2 font-semibold text-muted sm:px-3`}>
                  <Button variant="ghost" size="sm" type="button" onClick={header.column.getToggleSortingHandler()} className="!h-auto min-h-10 max-w-full justify-start whitespace-normal break-words px-1 text-left text-xs sm:text-sm" aria-label={`${String(header.column.columnDef.header)} sort`}>
                    {header.isPlaceholder ? null : <metricsTable.FlexRender header={header} />}{header.column.getIsSorted() === 'asc' ? ' ↑' : header.column.getIsSorted() === 'desc' ? ' ↓' : ''}
                  </Button>
                </th>))}</tr></thead>
                <tbody>{metricsTable.getRowModel().rows.map((row) => <tr key={row.id} className="border-b border-app last:border-0">{row.getAllCells().map((cell) => <td key={cell.id} className={`${cell.column.id === 'metric' ? 'hidden sm:table-cell' : ''} break-words px-1 py-2 text-app sm:px-3`}><metricsTable.FlexRender cell={cell} /></td>)}</tr>)}</tbody>
              </Table>
              {filteredMetricRows.length === 0 && <EmptyState title={copy.noMetricRows} icon={null} className="border-0 p-0 text-sm" />}
            </div>
          </Card>
        </>}
      </PageFrame>
    </Layout>
  );
};

export default MonitoringPage;
