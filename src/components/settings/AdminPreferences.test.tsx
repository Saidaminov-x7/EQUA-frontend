import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminPreferences from './AdminPreferences';

const mocks = vi.hoisted(() => ({ language: 'ru' }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => fallback || key,
    i18n: { language: mocks.language, changeLanguage: vi.fn() },
  }),
}));

vi.mock('../Dropdown/Dropdown', () => ({
  default: ({ children, trigger, contentClassName }: { children: ReactNode; trigger: ReactNode; contentClassName: string }) =>
    createElement('div', { 'data-dropdown-class': contentClassName }, trigger, children),
}));

vi.mock('../ThemeToggle/ThemeToggle', () => ({
  default: () => createElement('button', { type: 'button', 'aria-label': 'Toggle theme' }, 'Theme'),
}));

vi.mock('../ui/Button', () => ({
  Button: ({ children, className, ...props }: { children: ReactNode; className: string } & Record<string, unknown>) =>
    createElement('button', { ...props, className }, children),
}));

vi.mock('../ui/Card', () => ({
  Card: ({ children, title, description }: { children: ReactNode; title: ReactNode; description: ReactNode }) =>
    createElement('section', null, createElement('h2', null, title), createElement('p', null, description), children),
}));

describe('AdminPreferences', () => {
  beforeEach(() => { mocks.language = 'ru'; });

  it.each([
    ['ru', 'Настройки интерфейса', 'Язык интерфейса'],
    ['uz', 'Interfeys sozlamalari', 'Interfeys tili'],
    ['en', 'Interface preferences', 'Interface language'],
  ])('renders translated preferences and rounded language options for %s', (language, title, languageLabel) => {
    mocks.language = language;
    const markup = renderToStaticMarkup(createElement(AdminPreferences));

    expect(markup).toContain(title);
    expect(markup).toContain(languageLabel);
    expect(markup).toContain('role="menuitemradio"');
    expect(markup).toContain('data-dropdown-class="!rounded-[var(--radius-pill)]');
    expect(markup).toContain('RU');
    expect(markup).toContain('UZ');
    expect(markup).toContain('EN');
    expect(markup).toContain('Toggle theme');
    expect(markup).not.toContain('open-storefront');
  });
});
