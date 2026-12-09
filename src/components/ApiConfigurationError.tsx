import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './ui';

export function ApiConfigurationError({ reason }: { reason: string }) {
  const { t } = useTranslation();

  return (
    <main className="flex min-h-screen items-center justify-center bg-app px-4 py-8 text-app">
      <section role="alert" className="w-full max-w-lg border border-app bg-surface p-6 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400">
          <AlertTriangle size={24} aria-hidden="true" />
        </div>
        <h1 className="mb-2 text-xl font-bold">
          {t('apiConfiguration.title', { defaultValue: 'API configuration error' })}
        </h1>
        <p className="mb-5 text-sm text-muted">
          {t('apiConfiguration.description', { defaultValue: 'The API address is invalid. Contact your administrator.' })}
        </p>
        <details className="mb-5 text-left text-xs">
          <summary className="cursor-pointer text-muted">
            {t('apiConfiguration.details', { defaultValue: 'Technical details' })}
          </summary>
          <code className="mt-2 block break-words border border-app p-3">{reason}</code>
        </details>
        <Button type="button" onClick={() => window.location.reload()}>
          {t('apiConfiguration.reload', { defaultValue: 'Reload page' })}
        </Button>
      </section>
    </main>
  );
}
