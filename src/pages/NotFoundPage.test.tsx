import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import NotFoundPage from './NotFoundPage';

vi.mock('../components/Layout', () => ({
  default: ({ children }: { children: ReactNode }) => createElement('main', null, children),
}));

describe('NotFoundPage', () => {
  it('renders the return action with the shared button component as a router link', () => {
    const markup = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(NotFoundPage)));

    expect(markup).toContain('href="/"');
    expect(markup).toContain('inline-flex');
    expect(markup).toContain('Вернуться в панель');
    expect(markup).not.toContain('btn-primary');
  });
});
