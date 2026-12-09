import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import Layout from './Layout';
import { Button, Card, Input, Select } from './ui';
import { createPersonal, deletePersonal, listPersonal, updatePersonal, type PersonalRecord } from '../lib/personalCrudApi';
import { checkInHabitApi } from '../lib/habitsApi';

export type EntityField = { name: string; label: string; kind?: 'text' | 'textarea' | 'date' | 'datetime-local' | 'number' | 'select'; options?: string[]; required?: boolean };
export type EntityConfig = { resource: string; title: string; primary: string; fields: EntityField[]; checkIns?: boolean };

const inputClass = 'w-full rounded-2xl border border-app bg-surface px-4 py-3 text-app outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20';
const blankValues = (fields: EntityField[]) => Object.fromEntries(fields.map(({ name }) => [name, '']));

export default function PersonalEntityPage({ config }: { config: EntityConfig }) {
  const client = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>(() => blankValues(config.fields));
  const [editing, setEditing] = useState<string | null>(null);
  const query = useQuery({ queryKey: [config.resource], queryFn: () => listPersonal<PersonalRecord>(config.resource) });
  const save = useMutation({
    mutationFn: () => {
      const payload = Object.fromEntries(config.fields.flatMap((field) => {
        const raw = values[field.name]?.trim();
        if (!raw) return [];
        const value = field.kind === 'number' ? Number(raw)
          : field.kind === 'date' || field.kind === 'datetime-local' ? new Date(raw).toISOString()
            : raw;
        return [[field.name, value]];
      }));
      return editing ? updatePersonal(config.resource, editing, payload) : createPersonal(config.resource, payload);
    },
    onSuccess: () => { void client.invalidateQueries({ queryKey: [config.resource] }); setEditing(null); setValues(blankValues(config.fields)); toast.success(editing ? 'Saved' : 'Created'); },
    onError: () => toast.error('Could not save changes'),
  });
  const remove = useMutation({ mutationFn: (id: string) => deletePersonal(config.resource, id), onSuccess: () => { void client.invalidateQueries({ queryKey: [config.resource] }); toast.success('Deleted'); }, onError: () => toast.error('Could not delete item') });
  const checkIn = useMutation({ mutationFn: (id: string) => checkInHabitApi(id), onSuccess: () => { void client.invalidateQueries({ queryKey: [config.resource] }); toast.success('Habit checked in'); }, onError: () => toast.error('Could not record check-in') });

  const startEdit = (item: PersonalRecord) => {
    setEditing(item.id);
    setValues(Object.fromEntries(config.fields.map((field) => {
      const raw = item[field.name];
      if (typeof raw === 'string' && field.kind === 'datetime-local' && raw) return [field.name, new Date(raw).toISOString().slice(0, 16)];
      if (typeof raw === 'string' && field.kind === 'date' && raw) return [field.name, raw.slice(0, 10)];
      return [field.name, String(raw ?? '')];
    })));
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void save.mutateAsync(); };
  const titleOf = (item: PersonalRecord) => String(item[config.primary] ?? item.title ?? 'Untitled');

  return <Layout title={config.title}>
    <div className="mx-auto max-w-6xl space-y-6">
      <div><p className="text-sm text-muted">Your personal workspace</p><h1 className="mt-1 text-3xl font-semibold text-app">{config.title}</h1></div>
      <Card padding="lg" className="rounded-[var(--radius-card)] border border-app shadow-card">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-app"><span>{config.primary === 'name' ? 'Name' : 'Title'}</span><Input required value={values[config.primary] ?? ''} onChange={(event) => setValues({ ...values, [config.primary]: event.target.value })} placeholder={`Add ${config.title.toLowerCase()}`} /></label>
          {config.fields.filter(({ name }) => name !== config.primary).map((field) => <label key={field.name} className={`space-y-2 text-sm font-medium text-app ${field.kind === 'textarea' ? 'sm:col-span-2' : ''}`}><span>{field.label}</span>
            {field.kind === 'select' ? <Select value={values[field.name] ?? ''} placeholder="Choose…" ariaLabel={field.label} options={(field.options ?? []).map((option) => ({ value: option, label: option.replaceAll('_', ' ') }))} onChange={(value) => setValues({ ...values, [field.name]: value })} />
              : field.kind === 'textarea' ? <textarea className={`${inputClass} min-h-28`} value={values[field.name] ?? ''} required={field.required} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} />
                : <Input type={field.kind ?? 'text'} value={values[field.name] ?? ''} required={field.required} min={field.kind === 'number' ? 0 : undefined} max={field.name === 'progress' ? 100 : undefined} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} />}
          </label>)}
          <div className="flex gap-2 sm:col-span-2"><Button type="submit" variant="primary" disabled={save.isPending}><Plus size={16} />{save.isPending ? 'Saving…' : editing ? 'Save changes' : 'Add item'}</Button>{editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setValues(blankValues(config.fields)); }}><X size={16} />Cancel</Button>}</div>
        </form>
      </Card>
      {query.isLoading ? <Card padding="lg">Loading…</Card> : query.isError ? <Card padding="lg" role="alert">Could not load your items.</Card> : query.data?.length ? <div className="grid gap-4 md:grid-cols-2">
        {query.data.map((item) => <Card key={item.id} padding="lg" className="rounded-[var(--radius-card)] border border-app shadow-card">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-lg font-semibold text-app">{titleOf(item)}</h2><p className="mt-2 whitespace-pre-wrap text-sm text-muted">{String(item.description ?? item.content ?? '')}</p><div className="mt-3 flex flex-wrap gap-2">{config.fields.filter(({ name }) => name !== config.primary && item[name] != null && item[name] !== '').map(({ name }) => <span key={name} className="rounded-full bg-surface-soft px-3 py-1 text-xs text-muted">{name}: {String(item[name]).replaceAll('_', ' ')}</span>)}</div></div>
            <div className="flex shrink-0 gap-1"><Button type="button" variant="ghost" size="icon" aria-label="Edit" onClick={() => startEdit(item)}><Pencil size={16} /></Button><Button type="button" variant="ghost" size="icon" aria-label="Delete" disabled={remove.isPending} onClick={() => remove.mutate(item.id)}><Trash2 size={16} /></Button></div></div>
          {config.checkIns && <Button type="button" variant="outline" className="mt-4 rounded-full" disabled={checkIn.isPending} onClick={() => checkIn.mutate(item.id)}><Check size={16} />Check in today</Button>}
        </Card>)}
      </div> : <Card padding="lg" className="rounded-[var(--radius-card)] text-center text-muted">Nothing here yet. Add your first item above.</Card>}
    </div>
  </Layout>;
}
