import * as Sentry from '@sentry/react';
import { onCLS, onINP, onLCP, type Metric } from 'web-vitals';

const dsn = import.meta.env.VITE_SENTRY_DSN;
const release = import.meta.env.VITE_SENTRY_RELEASE || undefined;
const environment = import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE || 'unknown';
const apiOrigin = import.meta.env.VITE_API_URL;

export function sanitizeAdminSentryEvent<T extends Sentry.Event>(event: T): T {
  const sanitized = { ...event };
  delete sanitized.user;
  delete sanitized.request;
  delete sanitized.extra;
  delete sanitized.breadcrumbs;
  if (sanitized.contexts) {
    sanitized.contexts = { ...sanitized.contexts };
    delete sanitized.contexts.user;
  }
  if (sanitized.message) sanitized.message = 'Admin Panel error';
  if (sanitized.logentry) sanitized.logentry = { message: 'Admin Panel error' };
  if (sanitized.exception?.values) {
    sanitized.exception = {
      ...sanitized.exception,
      values: sanitized.exception.values.map((exception) => ({ ...exception, value: exception.value ? '[redacted]' : exception.value })),
    };
  }
  return sanitized as T;
}

export function captureAdminException(error: Error): void {
  Sentry.withScope((scope) => {
    scope.setTag('source', 'admin-error-boundary');
    Sentry.captureException(error);
  });
}

export function recordWebVital(metric: Metric): void {
  const unit = metric.name === 'CLS' ? 'none' : 'millisecond';
  Sentry.startSpan({ name: `web-vital ${metric.name}`, op: 'ui.web-vital', attributes: { 'web_vital.name': metric.name, 'web_vital.rating': metric.rating } }, () => {
    Sentry.setMeasurement(metric.name, metric.value, unit);
  });
}

if (typeof window !== 'undefined' && dsn) {
  Sentry.init({
    dsn,
    environment,
    ...(release ? { release } : {}),
    integrations: [Sentry.browserTracingIntegration()],
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
    },
    tracesSampleRate: environment === 'production' ? 0.1 : 1,
    tracePropagationTargets: [/^\/api\//, /^https:\/\/[^/]+\.up\.railway\.app\//, ...(apiOrigin ? [apiOrigin] : [])],
    beforeSend: sanitizeAdminSentryEvent,
    beforeSendTransaction: sanitizeAdminSentryEvent,
    initialScope: { tags: { service: 'equa-admin-panel' } },
  });
  onLCP(recordWebVital, { reportAllChanges: false });
  onINP(recordWebVital, { reportAllChanges: false });
  onCLS(recordWebVital, { reportAllChanges: false });
}
