import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import Header from './Header';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('../ui/Button', () => ({
  Button: ({ children, ...props }: ComponentProps<'button'>) => createElement('button', props, children),
}));
vi.mock('react-router-dom', () => ({ Link: ({ children, to, ...props }: { children: React.ReactNode; to: string }) => createElement('a', { href: to, ...props }, children) }));
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: { name: 'Alex' } }) }));

describe('Header', () => {
  it('shows the brand, project, notification and profile controls without command search', () => {
    const markup = renderToStaticMarkup(createElement(Header, {
      title: 'Overview',
      onToggleMobileMenu: vi.fn(),
    }));

    expect(markup).not.toContain('Search or type a command');
    expect(markup).toContain('EQUA overview');
    expect(markup).toContain('New Project');
    expect(markup).toContain('href="/notifications"');
    expect(markup).toContain('href="/profile"');
  });
});
