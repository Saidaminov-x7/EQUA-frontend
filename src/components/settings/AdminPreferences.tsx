import { MonitorCog } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Dropdown from '../Dropdown/Dropdown';
import ThemeToggle from '../ThemeToggle/ThemeToggle';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

const languages = [
  { code: 'ru', name: 'Русский' },
  { code: 'uz', name: 'Oʻzbekcha' },
  { code: 'en', name: 'English' },
] as const;

const copy = {
  ru: { title: 'Настройки интерфейса', description: 'Язык и цветовая тема.', language: 'Язык интерфейса', theme: 'Цветовая тема' },
  uz: { title: 'Interfeys sozlamalari', description: 'Til va rang mavzusi.', language: 'Interfeys tili', theme: 'Rang mavzusi' },
  en: { title: 'Interface preferences', description: 'Language and color theme.', language: 'Interface language', theme: 'Color theme' },
} as const;

export default function AdminPreferences() {
  const { i18n } = useTranslation();
  const languageCode = languages.some(({ code }) => i18n.language?.startsWith(code))
    ? languages.find(({ code }) => i18n.language?.startsWith(code))!.code
    : 'ru';
  const labels = copy[languageCode];

  const changeLanguage = (code: (typeof languages)[number]['code']) => {
    void i18n.changeLanguage(code);
    try {
      localStorage.setItem('i18nextLng', code);
    } catch {
      // The language remains changed for this session when storage is unavailable.
    }
  };

  return (
    <Card title={<span className="flex items-center gap-2"><MonitorCog size={17} aria-hidden="true" />{labels.title}</span>} description={labels.description}>
      <div className="grid gap-4 pt-2 sm:grid-cols-2">
        <Card padding="sm" className="flex min-w-0 items-center justify-between gap-3">
          <span className="text-sm font-medium text-app">{labels.language}</span>
          <Dropdown
            align="right"
            scrollable={false}
            matchTriggerWidth
            ariaLabel={`${labels.language}: ${languageCode.toUpperCase()}`}
            className="h-11 w-11 shrink-0"
            contentClassName="!rounded-[var(--radius-pill)] !w-11 !min-w-11 border border-app bg-surface p-0 shadow-xl"
            trigger={<span className="flex h-11 w-11 items-center justify-center border border-app bg-surface text-sm font-semibold text-app">{languageCode.toUpperCase()}</span>}
          >
            {languages.map(({ code, name }) => {
              const active = code === languageCode;
              return (
                <Button
                  key={code}
                  variant="ghost"
                  type="button"
                  role="menuitemradio"
                  aria-label={`${name} (${code.toUpperCase()})`}
                  aria-checked={active}
                  data-action-id={`admin.settings.language.${code}`}
                  onClick={() => changeLanguage(code)}
                  className={`!h-11 !min-h-11 w-full !min-w-0 !rounded-[var(--radius-pill)] px-0 text-center text-sm ${active ? 'bg-[var(--color-action-bg)] font-semibold text-[var(--color-on-action)] hover:!bg-[var(--color-action-bg)] hover:!text-[var(--color-on-action)]' : 'text-app hover:!bg-[var(--color-surface-soft)] hover:!text-app'}`}
                >
                  <span className="font-semibold">{code.toUpperCase()}</span>
                </Button>
              );
            })}
          </Dropdown>
        </Card>

        <Card padding="sm" className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-app">{labels.theme}</span>
          <ThemeToggle />
        </Card>

      </div>
    </Card>
  );
}
