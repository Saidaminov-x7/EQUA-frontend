import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AdminSecuritySection } from '../components/security/AdminSecuritySection';
import { Button } from '../components/ui';
import { Container } from '../components/ui/Container';
import { getAdminTotpStatusApi, logoutApi } from '../lib/authApi';
import { useAuthStore } from '../store/authStore';
import { useAuth } from '../hooks/useAuth';
import { getAdminDocumentTitle } from '../components/pageTitle';

export default function AdminTotpSetupPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const { user } = useAuth();
  useEffect(() => {
    document.title = getAdminDocumentTitle(t('security.twoFactor'));
  }, [i18n.language, t]);
  const status = useQuery({
    queryKey: ['admin', 'security', 'totp'],
    queryFn: getAdminTotpStatusApi,
    retry: false,
  });
  const telegramMfaActive = user?.adminRole === 'SUPER_ADMIN'
    && !status.isLoading
    && !status.isError
    && status.data?.enabled === false;

  return (
    <main className="min-h-screen bg-app py-8 sm:py-12">
      <Container maxWidth="760px">
        <div className="space-y-[var(--space-page-section)]">
          <header className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
              {t('security.requiredEyebrow')}
            </p>
            <h1 className="text-2xl font-bold text-app sm:text-3xl">
              {t(telegramMfaActive ? 'security.requiredTitleTelegram' : 'security.requiredTitle')}
            </h1>
            <p className="max-w-2xl text-sm text-muted sm:text-base">
              {t(telegramMfaActive ? 'security.requiredDescriptionTelegram' : 'security.requiredDescription')}
            </p>
          </header>

          <AdminSecuritySection />

          <div className="flex justify-end">
            <Button
              disabled={!status.data?.enabled && !telegramMfaActive}
              onClick={async () => {
                await logoutApi().catch(() => undefined);
                logout();
                navigate('/login', { replace: true });
              }}
            >
              {t('security.signInAgain')}
            </Button>
          </div>
        </div>
      </Container>
    </main>
  );
}
