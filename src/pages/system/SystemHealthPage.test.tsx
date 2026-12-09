import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useQuery } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SystemHealthPage from './SystemHealthPage';

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (_key: string, fallback: string) => fallback }) }));
vi.mock('../../components/Layout', () => ({ default: ({ children }: { children: ReactNode }) => createElement('main', null, children) }));

describe('system health loading states', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows shaped skeletons without implying that services are down or returning zero metrics', () => {
    vi.mocked(useQuery).mockReturnValue({ data: undefined, isLoading: true, isFetching: true, isError: false, refetch: vi.fn() } as never);
    const markup = renderToStaticMarkup(createElement(SystemHealthPage));

    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('animate-pulse');
    expect(markup).not.toContain('DOWN');
    expect(markup).not.toContain('0 / 0 MB');
    expect(markup).not.toContain('Обнаружена деградация сервисов');
  });

  it('uses the shared square status badges and button styling for service health', () => {
    vi.mocked(useQuery).mockReturnValue({
      data: {
        status: 'HEALTHY',
        uptimeSeconds: 3600,
        backend: { status: 'UP', latencyMs: 12 },
        database: { status: 'OK', latencyMs: 4 },
        redis: { status: 'UP', latencyMs: 2 },
        memory: { rssMb: 100, heapUsedMb: 50, heapTotalMb: 80, heapUsagePercent: 62.5 },
        nodeVersion: 'v24.0.0',
        timestamp: '2026-11-23T00:00:00Z',
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    } as never);
    const markup = renderToStaticMarkup(createElement(SystemHealthPage));

    expect(markup.split('rounded-[var(--radius-input)] border transition-colors select-none')).toHaveLength(4);
    expect(markup).not.toContain('rounded-2xl');
    expect(markup).not.toContain('btn-secondary');
    expect(markup).toContain('Backend API');
    expect(markup).toContain('PostgreSQL');
    expect(markup).toContain('Redis Cache');
  });
});
