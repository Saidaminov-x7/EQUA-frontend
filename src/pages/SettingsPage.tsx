import { FileInput } from '../components/ui/FileInput';
import { PageFrame } from '../components/ui/PageFrame';
import { Card as SurfaceCard } from '../components/ui/Card';
import { Textarea as SharedTextarea } from '../components/ui/Textarea';
import React, { useState, useEffect } from 'react';
import { Button } from '../components/ui/Button';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Layout from '../components/Layout';
import { getSiteSettingsApi, updateSiteSettingsApi, uploadSiteLogoApi, deleteSiteLogoApi, getMediaUrl } from '../lib/siteSettingsApi';
import i18n from '../i18n';

const SettingsPage: React.FC = () => {
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin', 'site-settings'],
    queryFn: getSiteSettingsApi,
  });

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false);

  // Синхронизируем локальное состояние с данными API
  // The query loads asynchronously; this intentionally hydrates an editable form from the server response.
  // oxlint-disable react/set-state-in-effect
  useEffect(() => {
    if (settings) {
      setMaintenanceMode(settings.maintenanceMode);
      setMessage(settings.maintenanceMessage || '');
      setLogoPreview(settings.logoUrl || null);
    }
  }, [settings]);
  // oxlint-enable react/set-state-in-effect

  const mutation = useMutation({
    mutationFn: updateSiteSettingsApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'site-settings'] });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    },
  });

  const handleSave = () => {
    mutation.mutate({
      maintenanceMode,
      maintenanceMessage: message || null,    });
  };

  const uploadLogoMutation = useMutation({
    mutationFn: uploadSiteLogoApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'site-settings'] });
    },
  });

  const deleteLogoMutation = useMutation({
    mutationFn: deleteSiteLogoApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'site-settings'] });
      setLogoFile(null);
      setLogoPreview(null);
    },
  });

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLogoFile(file);
    const previewUrl = URL.createObjectURL(file);
    setLogoPreview(previewUrl);
  };

  const handleUploadLogo = () => {
    if (!logoFile) return;
    uploadLogoMutation.mutate(logoFile);
  };

  const handleDeleteLogo = () => {
    deleteLogoMutation.mutate();
  };

  return (
    <Layout title="Настройки">
      <PageFrame className="pb-12">

        {/* ─── Режим обслуживания ─── */}
        <SurfaceCard className="">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-app">Режим обслуживания сайта</h2>
              <p className="text-sm text-muted mt-0.5">
                При включении пользователи будут перенаправлены на страницу технических работ.
                Вы всегда сможете зайти в админку и отключить режим.
              </p>
            </div>
            {/* Toggle switch */}
            {!isLoading && (
              <Button
                id="maintenance-toggle"
                onClick={() => setMaintenanceMode((v) => !v)}
                className={`
                  relative inline-flex items-center w-12 h-6 rounded-full transition-colors duration-200 flex-shrink-0 ml-4
                  ${maintenanceMode ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-600'}
                `}
                role="switch"
                aria-checked={maintenanceMode}
              >
                <span className={`
                  inline-block w-5 h-5 bg-white rounded-full shadow transform transition-transform duration-200
                  ${maintenanceMode ? 'translate-x-6' : 'translate-x-0.5'}
                `}/>
              </Button>
            )}
          </div>

          {/* Статус */}
          <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-4 ${
            maintenanceMode
              ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400'
              : 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
          }`}>
            <div className={`w-2 h-2 rounded-full ${maintenanceMode ? 'bg-amber-500' : 'bg-emerald-500'}`}/>
            {maintenanceMode ? '⚠️ Сайт переведён в режим обслуживания' : '✅ Сайт работает в штатном режиме'}
          </div>

          {/* Сообщение */}
          <div>
            <label htmlFor="maintenance-message" className="block text-sm font-medium text-app mb-1.5">
              Сообщение для пользователей
            </label>
            <SharedTextarea autoResize={false}
              id="maintenance-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Сайт временно недоступен. Мы проводим технические работы. Попробуйте позже."
              rows={3}
              className="input resize-none"
            />
            <p className="text-xs text-muted mt-1">
              Если оставить пустым, будет использовано стандартное сообщение
            </p>
          </div>

          {/* Кнопка сохранения */}
          <div className="flex items-center gap-3 mt-4">
            <Button
              id="save-settings-btn"
              onClick={handleSave}
              disabled={mutation.isPending}
              className="btn-primary disabled:opacity-50"
            >
              {mutation.isPending ? (
                <>
                  <svg className="admin-spinner-icon animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Сохранение...
                </>
              ) : 'Сохранить настройки'}
            </Button>
            {saved && (
              <span className="text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                ✓ Сохранено!
              </span>
            )}
            {mutation.isError && (
              <span className="text-sm text-red-500">Ошибка при сохранении</span>
            )}
          </div>
        </SurfaceCard>

        {/* ─── Информация об обновлении ─── */}
        {settings?.updatedAt && (
          <div className="text-xs text-muted">
            Последнее обновление: {new Date(settings.updatedAt).toLocaleString('ru-RU')}
            {settings.updatedBy && ` · ${settings.updatedBy.name}`}
          </div>
        )}

        {/* ─── Логотип платформы ─── */}
        <SurfaceCard className="">
          <h2 className="text-base font-semibold text-app mb-3">Логотип платформы</h2>
          <p className="text-sm text-muted mb-4">
            Загрузите логотип, который будет отображаться на сайте и в админ-панели.
          </p>

          <div className="flex items-center gap-4 mb-4">
            {logoPreview ? (
              <div className="relative">
                <img
                  src={getMediaUrl(logoPreview)}
                  alt="Логотип"
                  className="h-16 w-40 border border-app bg-surface p-2 object-contain"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = '/brand/equa-symbol.svg';
                    event.currentTarget.classList.add('brightness-0', 'dark:brightness-100');
                  }}
                />
                <Button
                  size="icon"
                  onClick={handleDeleteLogo}
                  disabled={deleteLogoMutation.isPending}
                  loading={deleteLogoMutation.isPending}
                  aria-label={deleteLogoMutation.isPending ? 'Удаляем логотип…' : 'Удалить логотип'}
                  title={deleteLogoMutation.isPending ? 'Удаляем логотип…' : 'Удалить логотип'}
                  className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center text-xs hover:bg-red-600 disabled:opacity-50"
                >
                  ×
                </Button>
              </div>
            ) : (
              <SurfaceCard padding="sm" className="flex h-16 w-40 items-center justify-center">
                <img src="/brand/equa-symbol.svg" alt="EQUA" className="max-h-full max-w-full object-contain" />
              </SurfaceCard>
            )}
          </div>

          <div className="flex items-center gap-3">
            <label className="btn-secondary cursor-pointer">
              <FileInput
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
              Выбрать файл
            </label>
            {logoFile && (
              <Button
                onClick={handleUploadLogo}
                disabled={uploadLogoMutation.isPending}
                loading={uploadLogoMutation.isPending}
                loadingLabel={i18n.t('common.loading')}
                className="btn-primary disabled:opacity-50"
              >
                {uploadLogoMutation.isPending ? 'Загрузка...' : 'Загрузить логотип'}
              </Button>
            )}
          </div>
          {uploadLogoMutation.isError && (
            <p className="text-sm text-red-500 mt-2">Ошибка при загрузке логотипа</p>
          )}
        </SurfaceCard>

        {/* ─── О системе ─── */}
        <SurfaceCard className="">
          <h2 className="text-base font-semibold text-app mb-3">О системе</h2>
          <dl className="space-y-2 text-sm">
            {[
              { label: 'Версия API', value: '1.0.0' },
              { label: 'Backend', value: 'Fastify + Prisma + PostgreSQL' },
              { label: 'Admin Panel', value: 'Vite + React + TanStack Query' },
              { label: 'API URL', value: import.meta.env.VITE_API_URL || 'localhost:3000' },
            ].map(({ label, value }) => (
              <div key={label} className="flex items-center justify-between py-1.5 border-b border-app last:border-0">
                <dt className="text-muted">{label}</dt>
                <dd className="font-medium text-app font-mono text-xs">{value}</dd>
              </div>
            ))}
          </dl>
        </SurfaceCard>
      </PageFrame>
    </Layout>
  );
};

export default SettingsPage;
