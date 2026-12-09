import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuery } from '@tanstack/react-query';
import MonitoringPage from './MonitoringPage';

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'en' } }) }));
vi.mock('../components/Layout', () => ({
  default: ({ children }: { children: ReactNode }) => createElement('main', null, children),
}));

describe('MonitoringPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useQuery)
      .mockReturnValueOnce({
        data: {
          service: 'backend', status: 'available', scope: 'instance-local', window: 'since-process-start',
          generatedAt: '2026-11-23T00:00:00.000Z', release: 'test', environment: 'test', sentry: 'not_configured',
          metrics: [{
            name: 'equa_http_requests_total', help: 'Requests', type: 'counter',
            values: [{ metricName: 'equa_http_requests_total', labels: { method: 'GET', route: '/health', status_code: '200' }, value: 4 }],
          }],
        }, isError: false, isFetching: false,
      } as never)
      .mockReturnValueOnce({
        data: { database: { latencyMs: 2 }, redis: { latencyMs: 1 }, memory: { rssMb: 24 } },
        isError: false, isFetching: false,
      } as never);
  });

  it('renders normalized HTTP metrics and backend health values', () => {
    const markup = renderToStaticMarkup(createElement(MonitoringPage));
    expect(markup).toContain('/health');
    expect(markup).toContain('4');
    expect(markup).toContain('2 ms');
    expect(markup).toContain('class="w-full border-collapse text-left text-sm !min-w-0 table-fixed"');
  });

  it('keeps the monitoring page available when a successful health response omits optional sections', () => {
    vi.mocked(useQuery).mockReset();
    vi.mocked(useQuery)
      .mockReturnValueOnce({ data: { service: 'backend', status: 'available', scope: 'instance-local', window: 'since-process-start', generatedAt: '2026-11-23T00:00:00.000Z', release: 'test', environment: 'test', sentry: 'not_configured', metrics: [] }, isError: false, isFetching: false } as never)
      .mockReturnValueOnce({ data: {}, isError: false, isFetching: false } as never);

    const markup = renderToStaticMarkup(createElement(MonitoringPage));
    expect(markup).toContain('PostgreSQL');
    expect(markup.match(/No data/g)).toHaveLength(9);
  });
});
