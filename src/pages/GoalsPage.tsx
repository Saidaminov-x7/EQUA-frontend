import { useState, type FormEvent } from 'react';
import { Check, Pencil, Target, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Badge, Button, Card, Input, Modal, Select, Textarea } from '../components/ui';
import { CollectionState, FormField, ModalActions, PersonalPageHeader } from '../components/personal/PersonalPageParts';
import { usePersonalCollection } from '../hooks/usePersonalCollection';
import { formatDate, handleFormSubmit, toLocalDateInput } from '../lib/personalPageUtils';
import { createGoalApi, deleteGoalApi, getGoalsApi, updateGoalApi, type Goal } from '../lib/goalsApi';

type GoalForm = { title: string; description: string; status: Goal['status']; progress: string; targetDate: string };
const emptyForm: GoalForm = { title: '', description: '', status: 'ACTIVE', progress: '0', targetDate: '' };
const statusVariants: Record<Goal['status'], 'status-active' | 'status-completed' | 'status-paused'> = { ACTIVE: 'status-active', COMPLETED: 'status-completed', PAUSED: 'status-paused' };
const statusLabel: Record<Goal['status'], string> = { ACTIVE: 'Active', COMPLETED: 'Completed', PAUSED: 'Paused' };

export default function GoalsPage() {
  const { query, save, remove } = usePersonalCollection<Goal>('goals', { list: getGoalsApi, create: createGoalApi, update: updateGoalApi, remove: deleteGoalApi });
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [form, setForm] = useState<GoalForm>(emptyForm);
  const goals = query.data ?? [];

  const close = () => { setIsOpen(false); setEditing(null); setForm(emptyForm); };
  const edit = (goal: Goal) => {
    setEditing(goal);
    setForm({ title: goal.title ?? '', description: goal.description ?? '', status: goal.status ?? 'ACTIVE', progress: String(goal.progress ?? 0), targetDate: toLocalDateInput(goal.targetDate) });
    setIsOpen(true);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    handleFormSubmit(event, () => {
      const progress = Number(form.progress);
      if (!Number.isInteger(progress) || progress < 0 || progress > 100) { toast.error('Progress must be a whole number from 0 to 100'); return; }
      const value: Partial<Goal> = { title: form.title.trim(), description: form.description.trim() || null, status: form.status, progress, targetDate: form.targetDate ? new Date(`${form.targetDate}T00:00:00`).toISOString() : null };
      save.mutate({ id: editing?.id, value }, { onSuccess: () => { toast.success(editing ? 'Goal updated' : 'Goal created'); close(); } });
    });
  };

  return <Layout title="Goals">
    <div className="admin-page-full-width space-y-6">
      <PersonalPageHeader title="Goals" description="Turn your priorities into visible progress, one milestone at a time." actionLabel="Add goal" onAction={() => setIsOpen(true)} />
      <section aria-label="Goal summary" className="grid gap-3 sm:grid-cols-3">
        {(['ACTIVE', 'COMPLETED', 'PAUSED'] as const).map((status) => <Card key={status} padding="md" className="border-app bg-surface">
          <div className="flex items-center justify-between"><span className="text-sm text-muted">{statusLabel[status]}</span><Badge variant={statusVariants[status]} size="sm">{statusLabel[status]}</Badge></div>
          <strong className="mt-3 block text-3xl font-semibold text-app">{goals.filter((goal) => (goal.status ?? 'ACTIVE') === status).length}</strong>
        </Card>)}
      </section>
      <CollectionState loading={query.isLoading} error={query.isError} empty={false}>
        {goals.length ? <section aria-label="Goals" className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {goals.map((goal) => {
            const status = goal.status ?? 'ACTIVE';
            const progress = Math.max(0, Math.min(100, goal.progress ?? 0));
            return <Card as="article" key={goal.id} padding="lg" className="border-app bg-surface">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3"><span className="mt-0.5 rounded-2xl bg-violet-500/15 p-2.5 text-violet-700 dark:text-violet-300"><Target size={19} aria-hidden="true" /></span><div className="min-w-0"><h2 className="break-words text-lg font-semibold text-app">{goal.title || 'Untitled goal'}</h2><p className="mt-1 text-sm text-muted">{goal.targetDate ? `Target ${formatDate(goal.targetDate)}` : 'No target date'}</p></div></div>
                <Badge variant={statusVariants[status]}>{statusLabel[status]}</Badge>
              </div>
              {goal.description && <p className="mt-5 line-clamp-2 text-sm leading-6 text-muted">{goal.description}</p>}
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between text-sm"><span className="text-muted">Progress</span><strong className="font-semibold text-app">{progress}%</strong></div>
                <div className="h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={`${goal.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><div className="h-full rounded-full bg-violet-400 transition-[width]" style={{ width: `${progress}%` }} /></div>
              </div>
              <div className="mt-5 flex justify-end gap-2 border-t border-app pt-4">
                <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${goal.title}`} onClick={() => edit(goal)}><Pencil size={16} /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${goal.title}`} disabled={remove.isPending} onClick={() => remove.mutate(goal.id)}><Trash2 size={16} /></Button>
                {status !== 'COMPLETED' && <Button type="button" variant="outline" className="rounded-full" onClick={() => { setEditing(goal); setForm({ title: goal.title ?? '', description: goal.description ?? '', status: 'COMPLETED', progress: '100', targetDate: goal.targetDate?.slice(0, 10) ?? '' }); setIsOpen(true); }}><Check size={15} />Complete</Button>}
              </div>
            </Card>;
          })}
        </section> : <Card as="section" padding="lg" className="border-app bg-surface text-center [background-image:none]" aria-label="No goals yet">
          <span className="mx-auto inline-flex rounded-2xl bg-violet-500/15 p-3 text-violet-700 dark:text-violet-300"><Target size={22} aria-hidden="true" /></span>
          <h2 className="mt-4 text-lg font-semibold text-app">Make progress visible</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">Add a goal to keep its progress, target date, and next milestone in one place.</p>
          <Button type="button" variant="outline" className="mt-5 rounded-full" onClick={() => setIsOpen(true)}>Create your first goal</Button>
        </Card>}
      </CollectionState>
    </div>
    <Modal isOpen={isOpen} onClose={close} title={editing ? 'Edit goal' : 'Create a goal'} subtitle="Set the outcome and track your progress." size="md" fullscreenOnMobile>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <FormField label="Goal title" className="sm:col-span-2"><Input required maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Build a steady reading habit" /></FormField>
        <FormField label="Description" className="sm:col-span-2"><Textarea rows={3} maxLength={10000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What will success look like?" /></FormField>
        <FormField label="Status"><Select ariaLabel="Status" value={form.status} options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'COMPLETED', label: 'Completed' }, { value: 'PAUSED', label: 'Paused' }]} onChange={(status) => setForm({ ...form, status: status as Goal['status'] })} /></FormField>
        <FormField label="Progress (%)"><Input type="number" min={0} max={100} step={1} required value={form.progress} onChange={(event) => setForm({ ...form, progress: event.target.value })} /></FormField>
        <FormField label="Target date" className="sm:col-span-2"><Input type="date" value={form.targetDate} onChange={(event) => setForm({ ...form, targetDate: event.target.value })} /></FormField>
        <div className="flex justify-end gap-2 border-t border-app pt-4 sm:col-span-2"><ModalActions pending={save.isPending} onCancel={close} saveLabel={editing ? 'Save goal' : 'Create goal'} /></div>
      </form>
    </Modal>
  </Layout>;
}
