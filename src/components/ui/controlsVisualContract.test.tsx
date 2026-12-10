import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { Card } from './Card';
import { Checkbox } from './Checkbox';
import { Input } from './Input';
import { Textarea } from './Textarea';
import { Select } from './Select';
import { Tabs } from './Tabs';
import { Pagination } from './Pagination';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => ({
      'select.choose': 'Choose...',
      'select.clear': 'Clear selected value',
      'select.searchPlaceholder': 'Search...',
      'select.noOptions': 'No results found',
      'common.clearField': 'Clear field',
    }[key] ?? key),
  }),
}));

describe('shared admin control visual and semantic contract', () => {
  it('allows cards to retain section semantics and accessible names', () => {
    const markup = renderToStaticMarkup(createElement(Card, { as: 'section', 'aria-label': 'Settings' }, 'Content'));
    expect(markup).toContain('<section');
    expect(markup).toContain('aria-label="Settings"');
    expect(markup).toContain('Content</section>');
  });

  it('uses the shared spacing token for the standard card padding', () => {
    const markup = renderToStaticMarkup(createElement(Card, null, 'Standard card'));
    expect(markup).toContain('p-[var(--space-card-padding)]');
    expect(markup).toContain('Standard card');
  });
  it('preserves external descriptions alongside error text in text fields', () => {
    const props = { id: 'test-field', 'aria-describedby': 'external-help', error: 'Required' };
    for (const field of [createElement(Input, props), createElement(Textarea, props)]) {
      const markup = renderToStaticMarkup(field);
      expect(markup).toContain('aria-describedby="external-help test-field-error"');
      expect(markup).toContain('aria-invalid="true"');
      expect(markup).toContain('id="test-field-error"');
    }
  });
  it('keeps text fields at the shared 44px control height', () => {
    const markup = renderToStaticMarkup(createElement(Input, { 'aria-label': 'Search' }));
    expect(markup).toContain('h-11');
    expect(markup).not.toContain('h-10');
    expect(markup).toContain('equa-field-control');
    expect(markup).toContain('focus-visible:border-primary-500');
    expect(markup).toContain('focus-visible:ring-primary-500/40');
  });
  it('renders storefront button tokens and square checkbox controls', () => {
    const button = renderToStaticMarkup(createElement(Button, null, 'Save'));
    const checkbox = renderToStaticMarkup(createElement(Checkbox, { label: 'Enabled', checked: true }));

    expect(button).toContain('rounded-[var(--radius-control)]');
    expect(button).toContain('bg-[var(--color-action-bg)]');
    expect(button).toContain('text-[var(--color-on-action)]');
    expect(button).toContain('focus-visible:ring-2');
    expect(checkbox).toContain('rounded-[var(--radius-input)]');
    expect(checkbox).toContain('h-11 w-8');
    expect(checkbox).toContain('items-center gap-2.5');
    expect(checkbox).toContain('h-[18px] w-[18px]');
    expect(checkbox).toContain('peer-checked:bg-[var(--color-primary)]');
    expect(checkbox).not.toContain('peer-checked:bg-primary-500');
  });

  it('uses shared action and surface tokens for segmented tabs', () => {
    const markup = renderToStaticMarkup(createElement(Tabs, {
      tabs: [{ id: 'pending', label: 'Pending' }, { id: 'done', label: 'Done' }],
      activeTab: 'pending',
      onChange: () => undefined,
    }));
    expect(markup).toContain('bg-surface p-1');
    expect(markup).toContain('bg-[var(--color-action-bg)]');
    expect(markup).toContain('text-[var(--color-on-action)]');
  });

  it('renders the Select clear action as a separate named button', () => {
    const markup = renderToStaticMarkup(createElement(Select, {
      label: 'Status',
      value: 'active',
      options: [{ value: 'active', label: 'Active' }],
      clearable: true,
      onChange: () => undefined,
    }));

    expect(markup).toContain('aria-label="Status: Clear selected value"');
    expect(markup).toContain('title="Clear selected value"');
    expect(markup).not.toContain('role="button"');
    expect(markup).toContain('rounded-[var(--radius-input)]');
  });

  it('renders a localized clear button for populated search inputs', () => {
    const markup = renderToStaticMarkup(createElement(Input, {
      type: 'search',
      value: 'shirt',
      clearable: true,
      onClear: () => undefined,
      onChange: () => undefined,
    }));

    expect(markup).toContain('aria-label="Clear field"');
    expect(markup).toContain('title="Clear field"');
    expect(markup).toContain('type="search"');
    expect(markup).toContain('rounded-[var(--radius-input)]');
  });

  it.each([15, 24])('shows the selected page size %s when it is outside the standard options', (pageSize) => {
    const markup = renderToStaticMarkup(createElement(Pagination, {
      currentPage: 1,
      totalPages: 3,
      pageSize,
      onPageChange: () => undefined,
      onPageSizeChange: () => undefined,
    }));

    expect(markup).toContain(`>${pageSize}</span>`);
    expect(markup).not.toContain('Choose...');
  });
});
