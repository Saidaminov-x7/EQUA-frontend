import { describe, expect, it } from 'vitest';
import type { MonitoringMetric } from './monitoringApi';
import { getHttpRequestMetricRows, getHttpRequestP95Bucket } from './monitoringMetrics';

const metrics: MonitoringMetric[] = [
  { name: 'equa_process_cpu_seconds_total', help: 'cpu', type: 'counter', values: [{ metricName: 'equa_process_cpu_seconds_total', labels: {}, value: 8 }] },
  { name: 'equa_http_requests_total', help: 'requests', type: 'counter', values: [
    { metricName: 'equa_http_requests_total', labels: { route: '/a', method: 'GET', status_code: '200' }, value: 95 },
    { metricName: 'equa_http_requests_total', labels: { route: '/b', method: 'POST', status_code: '500' }, value: 5 },
  ] },
  { name: 'equa_http_request_duration_seconds', help: 'duration', type: 'histogram', values: [
    { metricName: 'equa_http_request_duration_seconds_bucket', labels: { route: '/a', le: '0.1' }, value: 90 },
    { metricName: 'equa_http_request_duration_seconds_bucket', labels: { route: '/b', le: '0.1' }, value: 4 },
    { metricName: 'equa_http_request_duration_seconds_bucket', labels: { route: '/a', le: '0.5' }, value: 95 },
    { metricName: 'equa_http_request_duration_seconds_bucket', labels: { route: '/b', le: '0.5' }, value: 5 },
    { metricName: 'equa_http_request_duration_seconds_bucket', labels: { route: '/a', le: '+Inf' }, value: 100 },
    { metricName: 'equa_http_request_duration_seconds_bucket', labels: { route: '/b', le: '+Inf' }, value: 5 },
  ] },
];

describe('monitoring metric aggregation', () => {
  it('calculates p95 after summing each cumulative bucket across series', () => {
    expect(getHttpRequestP95Bucket(metrics)).toBe(0.5);
  });

  it('keeps runtime gauges and histogram buckets out of the HTTP request table', () => {
    const rows = getHttpRequestMetricRows(metrics);
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.metric === 'equa_http_requests_total')).toBe(true);
    expect(rows.some((row) => row.metric.includes('process') || row.metric.includes('duration'))).toBe(false);
  });

  it('returns no percentile when there are no observations or histogram', () => {
    expect(getHttpRequestP95Bucket([])).toBeNull();
    expect(getHttpRequestP95Bucket([{ ...metrics[2], values: [] }])).toBeNull();
  });

  it('reports when p95 is above the largest histogram bucket', () => {
    const highLatency = [{ ...metrics[2], values: metrics[2].values.map((item) => ({
      ...item,
      value: item.labels.le === '+Inf' ? 20 : item.labels.le === '0.1' ? 0 : 5,
    })) }];
    expect(getHttpRequestP95Bucket(highLatency)).toBe('above_max');
  });
});
