import { Component, type ReactNode, type ErrorInfo } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './ui';

const chunkError = /failed to fetch dynamically imported module|importing a module script failed|loading chunk .* failed/i;

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error('Admin panel crashed:', error, info);
    if (import.meta.env.VITE_SENTRY_DSN) {
      void import('../lib/observability')
        .then(({ captureAdminException }) => captureAdminException(error))
        .catch(() => { /* Error reporting must never block recovery UI. */ });
    }
    const isStaleChunk = chunkError.test(error.message);
    const retryKey = 'equa-admin-chunk-retry';

    if (isStaleChunk && navigator.onLine) {
      try {
        const lastRetry = Number(window.sessionStorage.getItem(retryKey) || 0);
        if (!lastRetry || Date.now() - lastRetry > 60_000) {
          window.sessionStorage.setItem(retryKey, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Keep the manual recovery UI available when browser storage is disabled.
      }
    } else {
      try { window.sessionStorage.removeItem(retryKey); } catch { /* Storage is optional. */ }
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-app text-center select-none">
          <div className="flex flex-col items-center justify-center max-w-md w-full p-5 rounded-[var(--radius-card)] border border-app bg-surface/80 shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-[var(--radius-input)] bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 mb-4 shadow-xs">
              <AlertTriangle size={28} strokeWidth={1.75} />
            </div>
            <h1 className="text-xl font-bold text-app mb-2">Не удалось открыть раздел</h1>
            <p className="text-xs text-muted max-w-sm mb-6 leading-relaxed">
              {chunkError.test(this.state.error?.message ?? '') ? 'Файл раздела не загрузился. Возможно, панель обновилась или прервалось соединение. Проверьте подключение и обновите страницу.' : 'При отображении раздела произошла ошибка. Попробуйте обновить страницу.'}
            </p>
            <details className="mb-4 max-w-full text-left text-xs"><summary>Технические сведения</summary><p className="break-all">{import.meta.env.DEV ? this.state.error?.message : chunkError.test(this.state.error?.message ?? '') ? 'MODULE_LOAD_FAILED' : 'RENDER_FAILED'}</p></details>
            <Button
              variant="primary"
              size="md"
              onClick={() => window.location.reload()}
              icon={<RefreshCw size={16} />}
              className="!rounded-[var(--radius-pill)]"
            >
              Перезагрузить страницу
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
