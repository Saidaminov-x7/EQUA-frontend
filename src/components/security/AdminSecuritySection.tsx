import { useTranslation } from 'react-i18next';
import { Card } from '../ui/Card';

export function AdminSecuritySection() {
  const { t } = useTranslation();
  return <Card as="section" aria-labelledby="admin-security-heading">
    <h3 id="admin-security-heading" className="text-base font-semibold text-app">{t('security.title')}</h3>
    <p className="mt-2 text-sm text-muted">{t('security.description')}</p>
  </Card>;
}
