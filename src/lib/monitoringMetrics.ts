import type { MonitoringMetric } from './monitoringApi';

export interface HttpRequestMetricRow {
  metric: string;
  route: string;
  method: string;
  status: string;
  count: number;
}

export function getHttpRequestMetricRows(metrics: MonitoringMetric[]): HttpRequestMetricRow[] {
  const requestMetric = metrics.find((metric) => metric.name === 'equa_http_requests_total');
  return requestMetric?.values.map((item) => ({
    metric: requestMetric.name,
    route: String(item.labels.route || '—'),
    method: String(item.labels.method || '—'),
    status: String(item.labels.status_code || '—'),
    count: item.value,
  })) ?? [];
}

export function getHttpRequestP95Bucket(metrics: MonitoringMetric[]): number | 'above_max' | null {
  const histogram = metrics.find((metric) => metric.name === 'equa_http_request_duration_seconds');
  if (!histogram) return null;

  const total = histogram.values
    .filter((item) => item.metricName.endsWith('_bucket') && item.labels.le === '+Inf')
    .reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return null;

  const aggregatedBuckets = new Map<number, number>();
  for (const bucket of histogram.values) {
    if (!bucket.metricName.endsWith('_bucket') || bucket.labels.le === '+Inf') continue;
    const upperBound = Number(bucket.labels.le);
    if (!Number.isFinite(upperBound)) continue;
    aggregatedBuckets.set(upperBound, (aggregatedBuckets.get(upperBound) ?? 0) + bucket.value);
  }

  const threshold = total * 0.95;
  const sortedBuckets = [...aggregatedBuckets.entries()].sort(([a], [b]) => a - b);
  return sortedBuckets.find(([, count]) => count >= threshold)?.[0] ?? (sortedBuckets.length ? 'above_max' : null);
}
