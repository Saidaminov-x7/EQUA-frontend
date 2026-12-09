import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getAdminTotpStatusApi } from '../../lib/authApi';
import { useAuth } from '../../hooks/useAuth';
import { Button, Card, PageFrame } from '../ui';
import FullScreenLoader from '../ui/FullScreenLoader';
import Layout from '../Layout';
import { AdminTotpRequiredPage } from './AdminTotpRequiredPage';

interface AdminTotpAccessGateProps {
  children: ReactNode;
}

export function AdminTotpAccessGate({ children }: AdminTotpAccessGateProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const serverEnforcedTelegramMfa = user?.adminRole === 'SUPER_ADMIN';
  const [awaitingRecoveryCodeAcknowledgement, setAwaitingRecoveryCodeAcknowledgement] = useState(false);
  const status = useQuery({
    queryKey: ['admin', user?.id ?? 'anonymous', 'security', 'totp'],
    queryFn: getAdminTotpStatusApi,
    enabled: Boolean(user?.id) && !serverEnforcedTelegramMfa,
    staleTime: 0,
    retry: false,
  });

  // SUPER_ADMIN login MFA is enforced by the backend through Telegram. The
  // client-side TOTP gate applies only to accounts that can configure TOTP here.
  if (serverEnforcedTelegramMfa) return <>{children}</>;

  if (status.isLoading) return <FullScreenLoader label={t('security.statusLoading')} />;

  if (status.isError || !status.data) {
    return (
      <Layout title={t('security.twoFactor')}>
        <PageFrame className="pb-12">
          <Card as="section" role="alert" className="space-y-4">
            <h1 className="text-xl font-bold text-app">{t('security.statusError')}</h1>
            <p className="text-sm text-muted">{t('security.statusUnavailableDescription')}</p>
            <Button onClick={() => { void status.refetch(); }} loading={status.isFetching} loadingLabel={t('common.loading')}>
              {t('common.retry', { defaultValue: 'Retry' })}
            </Button>
          </Card>
        </PageFrame>
      </Layout>
    );
  }

  if (!status.data.enabled || awaitingRecoveryCodeAcknowledgement) {
    return (
      <AdminTotpRequiredPage
        onSetupEnabled={() => setAwaitingRecoveryCodeAcknowledgement(true)}
        onRecoveryCodesAcknowledged={() => setAwaitingRecoveryCodeAcknowledgement(false)}
      />
    );
  }
  return <>{children}</>;
}
