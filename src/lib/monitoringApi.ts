import { api } from './axios';

export interface MonitoringMetric {
  name: string;
  help: string;
  type: string;
  values: Array<{ metricName: string; labels: Record<string, string | number>; value: number }>;
}

interface BackendMonitoringSnapshot {
  service: 'backend';
  status: 'available' | 'degraded';
  scope: 'instance-local';
  window: 'since-process-start';
  generatedAt: string;
  release: string;
  environment: string;
  sentry: 'configured' | 'not_configured';
  metrics: MonitoringMetric[];
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeLabels(value: unknown): Record<string, string | number> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, label]) => (
    typeof label === 'string' || (typeof label === 'number' && Number.isFinite(label))
  ))) as Record<string, string | number>;
}

export async function getBackendMonitoringSnapshot(): Promise<BackendMonitoringSnapshot> {
  const { data } = await api.get<unknown>('/admin/monitoring/metrics');
  if (!isRecord(data) || !Array.isArray(data.metrics)) {
    throw new Error('Invalid monitoring metrics response');
  }

  // Prometheus serializes label data as `metricLabels`; normalize once at the HTTP boundary.
  const metrics = data.metrics.flatMap((metric): MonitoringMetric[] => {
    if (!isRecord(metric) || typeof metric.name !== 'string' || typeof metric.help !== 'string' || typeof metric.type !== 'string' || !Array.isArray(metric.values)) {
      return [];
    }

    const metricName = metric.name;
    const values = metric.values.flatMap((item): MonitoringMetric['values'] => {
      if (!isRecord(item) || typeof item.value !== 'number' || !Number.isFinite(item.value)) return [];
      return [{
        metricName: typeof item.metricName === 'string' ? item.metricName : metricName,
        labels: normalizeLabels(item.metricLabels ?? item.labels),
        value: item.value,
      }];
    });

    return [{ name: metricName, help: metric.help, type: metric.type, values }];
  });

  return { ...data, metrics } as BackendMonitoringSnapshot;
}
