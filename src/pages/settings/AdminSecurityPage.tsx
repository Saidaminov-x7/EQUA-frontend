import { useTranslation } from 'react-i18next';
import { AdminSecuritySection } from '../../components/security/AdminSecuritySection';
import { Card } from '../../components/ui/Card';
import { PageFrame } from '../../components/ui/PageFrame';
import Layout from '../../components/Layout';

export default function AdminSecurityPage() {
  const { t } = useTranslation();
  return (
    <Layout title={t('security.twoFactor')}>
      <PageFrame className="pb-12">
        <header className="mb-6">
          <h1 className="text-xl font-bold text-app">{t('security.twoFactor')}</h1>
          <p className="mt-1 text-sm text-muted">{t('security.description')}</p>
        </header>
        <Card as="section" role="note" className="mb-6">
          <p className="text-sm text-app">{t('security.superAdminScopeNote')}</p>
          <p className="mt-2 text-sm text-app">{t('security.telegramVsTotpNote')}</p>
        </Card>
        <AdminSecuritySection />
      </PageFrame>
    </Layout>
  );
}
