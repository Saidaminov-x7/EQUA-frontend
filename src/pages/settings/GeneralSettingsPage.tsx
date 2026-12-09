import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import Layout from '../../components/Layout';
import { Button, Card, Input, Switch, Textarea } from '../../components/ui';
import { getSiteSettingsApi, updateSiteSettingsApi } from '../../lib/siteSettingsApi';
import AdminPreferences from '../../components/settings/AdminPreferences';

const labels = {
  en: { title: 'General Settings', name: 'Workspace name', email: 'Contact email', phone: 'Contact phone', maintenance: 'Maintenance mode', message: 'Maintenance message', save: 'Save settings', saved: 'Settings saved', error: 'Could not save settings' },
  ru: { title: 'Общие настройки', name: 'Название пространства', email: 'Контактный email', phone: 'Контактный телефон', maintenance: 'Режим обслуживания', message: 'Сообщение обслуживания', save: 'Сохранить настройки', saved: 'Настройки сохранены', error: 'Не удалось сохранить настройки' },
  uz: { title: 'Umumiy sozlamalar', name: 'Ish maydoni nomi', email: 'Aloqa emaili', phone: 'Aloqa telefoni', maintenance: 'Texnik xizmat rejimi', message: 'Texnik xizmat xabari', save: 'Sozlamalarni saqlash', saved: 'Sozlamalarni saqlab bo‘lmadi', error: 'Sozlamalarni saqlab bo‘lmadi' },
};
export default function GeneralSettingsPage() {
  const { i18n } = useTranslation();
  const text = labels[i18n.language.startsWith('uz') ? 'uz' : i18n.language.startsWith('en') ? 'en' : 'ru'];
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['admin', 'site-settings'], queryFn: getSiteSettingsApi });
  const [siteName, setSiteName] = useState('EQUA');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  useEffect(() => { if (!query.data) return; setSiteName(query.data.siteName); setContactEmail(query.data.contactEmail); setContactPhone(query.data.contactPhone); setMaintenanceMode(query.data.maintenanceMode); setMaintenanceMessage(query.data.maintenanceMessage ?? ''); }, [query.data]);
  const save = useMutation({ mutationFn: () => updateSiteSettingsApi({ siteName, contactEmail, contactPhone, maintenanceMode, maintenanceMessage: maintenanceMessage || null }), onSuccess: () => { void client.invalidateQueries({ queryKey: ['admin', 'site-settings'] }); toast.success(text.saved); }, onError: () => toast.error(text.error) });
  return <Layout title={text.title}><div className="mx-auto max-w-4xl space-y-6"><header><h1 className="text-3xl font-semibold text-app">{text.title}</h1></header>{query.isError && <p role="alert" className="text-red-500">{text.error}</p>}<Card padding="lg" className="rounded-[var(--radius-card)]"><form onSubmit={(event) => { event.preventDefault(); save.mutate(); }} className="space-y-5"><Input label={text.name} value={siteName} onChange={(event) => setSiteName(event.target.value)} minLength={2} required /><div className="grid gap-4 sm:grid-cols-2"><Input label={text.email} type="email" value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} /><Input label={text.phone} value={contactPhone} onChange={(event) => setContactPhone(event.target.value)} /></div><Switch checked={maintenanceMode} onChange={setMaintenanceMode} ariaLabel={text.maintenance} /><span className="ml-2 text-sm text-app">{text.maintenance}</span>{maintenanceMode && <Textarea label={text.message} value={maintenanceMessage} onChange={(event) => setMaintenanceMessage(event.target.value)} rows={3} />}<div><Button type="submit" disabled={save.isPending || query.isLoading}>{save.isPending ? '…' : text.save}</Button></div></form></Card><AdminPreferences /></div></Layout>;
}
