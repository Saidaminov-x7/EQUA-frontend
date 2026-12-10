import type { ReactNode } from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import { Button, Card } from '../ui';

export function PersonalPageHeader({
  eyebrow = 'Personal workspace',
  title,
  description,
  actionLabel,
  onAction,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-app">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">{description}</p>
      </div>
      <Button type="button" variant="primary" className="shrink-0 rounded-full" onClick={onAction}>
        <Plus size={16} aria-hidden="true" />{actionLabel}
      </Button>
    </header>
  );
}

export function FormField({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <label className={`grid gap-2 text-sm font-medium text-app ${className}`}><span>{label}</span>{children}</label>;
}

export function ModalActions({ pending, onCancel, saveLabel = 'Save', formId }: { pending: boolean; onCancel: () => void; saveLabel?: string; formId?: string }) {
  return <><Button type="button" variant="outline" className="rounded-full" onClick={onCancel}>Cancel</Button><Button type="submit" form={formId} variant="primary" className="rounded-full" disabled={pending}>{pending ? 'Saving…' : saveLabel}</Button></>;
}

export function CollectionState({
  loading,
  error,
  empty,
  children,
}: {
  loading: boolean;
  error: boolean;
  empty: boolean;
  children: ReactNode;
}) {
  if (loading) return <Card padding="lg" className="border-app bg-[#101010] [background-image:none] text-sm text-muted">Loading your items…</Card>;
  if (error) return <Card padding="lg" role="alert" className="flex items-center gap-3 border-rose-500/30 bg-[#101010] [background-image:none] text-sm text-app"><AlertCircle size={18} className="text-rose-400" />Could not load your items. Refresh to try again.</Card>;
  if (empty) return <Card as="section" padding="lg" className="border-app bg-[#101010] [background-image:none] text-center"><p className="text-lg font-medium text-app">Nothing here yet</p><p className="mt-2 text-sm text-muted">Create your first item to see it in your workspace.</p></Card>;
  return children;
}
