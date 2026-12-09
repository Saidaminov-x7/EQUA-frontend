import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import NotificationsPage from './NotificationsPage';

const mocks = vi.hoisted(() => ({
  query: {} as Record<string, unknown>,
  refetch: vi.fn(),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ ...mocks.query, refetch: mocks.refetch }),
  useMutation: () => ({ mutate: vi.fn(), isPending: false, variables: undefined }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'ru' },
    t: (key: string) => ({
      'header.notifications': 'Уведомления',
      'header.markAllRead': 'Прочитать все',
      'header.notificationError': 'Не удалось загрузить уведомления.',
      'header.noNotifications': 'Новых уведомлений нет',
      'common.refresh': 'Обновить',
      'common.loading': 'Загрузка',
    })[key] ?? key,
  }),
}));
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
vi.mock('../components/Layout', () => ({
  default: ({ children }: { children: ReactNode }) => createElement('main', null, children),
}));
vi.mock('../lib/notificationsApi', () => ({
  getNotificationsApi: vi.fn(),
  markAllNotificationsReadApi: vi.fn(),
  markNotificationReadApi: vi.fn(),
}));

describe('NotificationsPage loading and error states', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.query = {
      isLoading: false,
      isError: false,
      isRefetching: false,
      data: undefined,
    };
  });

  it('shows notification-shaped skeleton rows and hides bulk actions while loading', () => {
    mocks.query = { isLoading: true, isError: false, isRefetching: false, data: undefined };

    const markup = renderToStaticMarkup(createElement(NotificationsPage));

    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('aria-label="Уведомления"');
    expect(markup).not.toContain('Прочитать все');
    expect(markup.match(/h-3 w-24 shrink-0/g)).toHaveLength(3);
    expect(markup.match(/h-3 w-4\/5/g)).toHaveLength(3);
  });

  it('keeps the load error compact and aligned with a visible retry action', () => {
    mocks.query = { isLoading: false, isError: true, isRefetching: false, data: undefined };

    const markup = renderToStaticMarkup(createElement(NotificationsPage));

    expect(markup).toContain('Не удалось загрузить уведомления.');
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('Обновить');
    expect(markup).toContain('sm:justify-between');
    expect(markup).not.toContain('mx-auto max-w-xl');
    expect(markup).not.toContain('Прочитать все');
  });
});
