import { useTranslation } from 'react-i18next';
import { AdminSecuritySection } from './AdminSecuritySection';
import Layout from '../Layout';
import { Card } from '../ui/Card';
import { PageFrame } from '../ui/PageFrame';

interface AdminTotpRequiredPageProps {
  onSetupEnabled?: () => void;
  onRecoveryCodesAcknowledged?: () => void;
}

export function AdminTotpRequiredPage({ onSetupEnabled, onRecoveryCodesAcknowledged }: AdminTotpRequiredPageProps) {
  const { t } = useTranslation();

  return (
    <Layout title={t('security.setupRequiredTitle')}>
      <PageFrame className="pb-12">
        <header className="mb-6">
          <h1 className="text-xl font-bold text-app">{t('security.setupRequiredTitle')}</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted">{t('security.setupRequiredDescription')}</p>
        </header>
        <Card as="section" role="note" className="mb-6 border-l-4 border-l-primary-500">
          <p className="text-sm text-app">{t('security.telegramVsTotpNote')}</p>
        </Card>
        <AdminSecuritySection onSetupEnabled={onSetupEnabled} onRecoveryCodesAcknowledged={onRecoveryCodesAcknowledged} />
      </PageFrame>
    </Layout>
  );
}
