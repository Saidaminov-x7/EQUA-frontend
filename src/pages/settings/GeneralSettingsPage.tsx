import { useTranslation } from 'react-i18next';
import Layout from '../../components/Layout';
import AdminPreferences from '../../components/settings/AdminPreferences';

export default function GeneralSettingsPage() {
  const { i18n } = useTranslation();
  const title = i18n.language.startsWith('uz') ? 'Umumiy sozlamalar' : i18n.language.startsWith('en') ? 'General Settings' : 'Общие настройки';
  return <Layout title={title}><div className="admin-page-full-width space-y-6"><h1 className="text-3xl font-semibold text-app">{title}</h1><AdminPreferences /></div></Layout>;
}
