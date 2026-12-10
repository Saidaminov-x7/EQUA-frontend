import { useTranslation } from 'react-i18next';
import { AdminSecuritySection } from '../../components/security/AdminSecuritySection';
import { PageFrame } from '../../components/ui/PageFrame';
import Layout from '../../components/Layout';

export default function AdminSecurityPage() {
  const { t } = useTranslation();
  return (
    <Layout title={t('security.title')}>
      <PageFrame className="pb-12">
        <header className="mb-6">
          <h1 className="text-xl font-bold text-app">{t('security.title')}</h1>
          <p className="mt-1 text-sm text-muted">{t('security.description')}</p>
        </header>
        <AdminSecuritySection />
      </PageFrame>
    </Layout>
  );
}
