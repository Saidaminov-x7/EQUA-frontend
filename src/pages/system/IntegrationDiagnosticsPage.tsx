import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import Layout from '../../components/Layout';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Badge } from '../../components/ui/Badge';
import { PageFrame } from '../../components/ui/PageFrame';
import { getIntegrationDiagnostics } from '../../lib/integrationDiagnosticsApi';

const copy = {
  ru: {
    title: 'Диагностика интеграций', loading: 'Загрузка…', error: 'Не удалось загрузить диагностику.',
    empty: 'Для интеграций пока нет диагностических данных.', enabled: 'Функция включена', configured: 'Настроена',
    implementation: 'Реализация', verification: 'Проверка', lastSuccess: 'Последняя успешная операция',
    degraded: 'Работает с ограничениями', yes: 'Да', no: 'Нет', none: 'Нет данных',
    warning: 'Секреты, ключи и приватные адреса здесь не отображаются.',
  },
  uz: {
    title: 'Integratsiyalar diagnostikasi', loading: 'Yuklanmoqda…', error: 'Diagnostikani yuklab bo‘lmadi.',
    empty: 'Integratsiyalar uchun hozircha diagnostika ma’lumotlari yo‘q.', enabled: 'Funksiya yoqilgan', configured: 'Sozlangan',
    implementation: 'Amalga oshirilishi', verification: 'Tekshiruv', lastSuccess: 'Oxirgi muvaffaqiyatli amal',
    degraded: 'Cheklangan holatda ishlayapti', yes: 'Ha', no: 'Yo‘q', none: 'Ma’lumot yo‘q',
    warning: 'Maxfiy kalitlar va yopiq manzillar ko‘rsatilmaydi.',
  },
  en: {
    title: 'Integration diagnostics', loading: 'Loading…', error: 'Diagnostics could not be loaded.',
    empty: 'No diagnostic data is available for integrations yet.', enabled: 'Feature enabled', configured: 'Configured',
    implementation: 'Implementation', verification: 'Verification', lastSuccess: 'Last successful operation',
    degraded: 'Degraded', yes: 'Yes', no: 'No', none: 'No data',
    warning: 'Secrets, API keys, and private URLs are not shown.',
  },
} as const;

const rateCopy = {
  ru: { provider: 'Провайдер курса', rate: 'Текущий курс CNY → UZS', fetched: 'Курс получен', providerTime: 'Время провайдера', stale: 'Устаревший курс' },
  uz: { provider: 'Valyuta kursi provayderi', rate: 'Joriy CNY → UZS kursi', fetched: 'Kurs olingan vaqt', providerTime: 'Provayder vaqti', stale: 'Eskirgan kurs' },
  en: { provider: 'Rate provider', rate: 'Current CNY → UZS rate', fetched: 'Rate fetched', providerTime: 'Provider timestamp', stale: 'Stale rate' },
} as const;

export default function IntegrationDiagnosticsPage() {
  const { i18n } = useTranslation();
  const locale = i18n.language.startsWith('en') ? 'en' : i18n.language.startsWith('uz') ? 'uz' : 'ru';
  const text = copy[locale];
  const rateLabels = rateCopy[locale];
  const query = useQuery({ queryKey: ['admin', 'integration-diagnostics'], queryFn: getIntegrationDiagnostics, refetchInterval: 60_000 });
  return (
    <Layout title={text.title}>
      <PageFrame className="space-y-4 pb-12">
        <p className="text-sm text-muted">{text.warning}</p>
        {query.isPending ? <Card role="status">{text.loading}</Card> : query.isError ? <Card role="alert" className="text-rose-600">{text.error}</Card> : query.data?.length === 0 ? <EmptyState title={text.empty} /> : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {query.data?.map((item) => <li key={item.name}><Card className="h-full space-y-3">
              <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold">{item.name}</h2>{item.degraded && <Badge variant="warning">{text.degraded}</Badge>}</div>
              <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 text-sm">
                <dt>{text.enabled}</dt><dd>{item.featureEnabled ? text.yes : text.no}</dd>
                <dt>{text.configured}</dt><dd>{item.configured ? text.yes : text.no}</dd>
                <dt>{text.implementation}</dt><dd className="font-mono text-xs">{item.implementationStatus}</dd>
                <dt>{text.verification}</dt><dd className="font-mono text-xs">{item.verificationStatus}</dd>
                <dt>{text.lastSuccess}</dt><dd>{item.lastSuccessfulOperation ? new Date(item.lastSuccessfulOperation).toLocaleString(locale) : text.none}</dd>
                {item.name === 'Currency' && <>
                  <dt>{rateLabels.provider}</dt><dd>{item.rateProvider ?? text.none}</dd>
                  <dt>{rateLabels.rate}</dt><dd>{item.currentRate === null || item.currentRate === undefined ? text.none : `${item.currentRate.toLocaleString(locale)} UZS`}</dd>
                  <dt>{rateLabels.fetched}</dt><dd>{item.rateFetchedAt ? new Date(item.rateFetchedAt).toLocaleString(locale) : text.none}</dd>
                  <dt>{rateLabels.providerTime}</dt><dd>{item.providerTimestamp ? new Date(item.providerTimestamp).toLocaleString(locale) : text.none}</dd>
                  <dt>{rateLabels.stale}</dt><dd>{item.stale === null || item.stale === undefined ? text.none : item.stale ? text.yes : text.no}</dd>
                </>}
              </dl>
            </Card></li>)}
          </ul>
        )}
      </PageFrame>
    </Layout>
  );
}
