import { useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Flame, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { CollectionState, FormField, ModalActions, PersonalPageHeader } from '../components/personal/PersonalPageParts';
import { usePersonalCollection } from '../hooks/usePersonalCollection';
import { Badge, Button, Card, Input, Modal, Select } from '../components/ui';
import { checkInHabitApi, createHabitApi, deleteHabitApi, getHabitsApi, updateHabitApi, type HabitWithCheckIns } from '../lib/habitsApi';
import { getHabitStreak, getRecentHabitDays } from '../lib/habitStreak';

type HabitForm = { id?: string; title: string; cadence: HabitWithCheckIns['cadence']; status: HabitWithCheckIns['status'] };
const newHabit = (): HabitForm => ({ title: '', cadence: 'DAILY', status: 'ACTIVE' });
const cadenceOptions = [{ value: 'DAILY', label: 'Daily' }, { value: 'WEEKLY', label: 'Weekly' }, { value: 'CUSTOM', label: 'Custom' }];
const statusOptions = [{ value: 'ACTIVE', label: 'Active' }, { value: 'ARCHIVED', label: 'Archived' }];

function dateKey(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export default function HabitsPage() {
  const collection = usePersonalCollection('habits', { list: getHabitsApi, create: createHabitApi, update: updateHabitApi, remove: deleteHabitApi });
  const client = useQueryClient();
  const [form, setForm] = useState<HabitForm>(newHabit);
  const [isOpen, setIsOpen] = useState(false);
  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const activeCount = useMemo(() => collection.query.data?.filter((habit) => habit.status === 'ACTIVE').length ?? 0, [collection.query.data]);
  const checkIn = useMutation({
    mutationFn: (id: string) => checkInHabitApi(id),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ['habits'] }); toast.success('Habit checked in'); },
    onError: () => toast.error('Could not record check-in'),
  });

  const openCreate = () => { setForm(newHabit()); setIsOpen(true); };
  const openEdit = (habit: HabitWithCheckIns) => {
    setForm({ id: habit.id, title: habit.title ?? '', cadence: habit.cadence, status: habit.status });
    setIsOpen(true);
  };
  const close = () => { setIsOpen(false); setForm(newHabit()); };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { id, title, cadence, status } = form;
    collection.save.mutate({ id, value: { title: title.trim(), cadence, status } }, {
      onSuccess: () => { close(); toast.success(id ? 'Saved' : 'Habit created'); },
    });
  };

  return <Layout title="Habits">
    <div className="admin-page-full-width space-y-6">
      <PersonalPageHeader title="Habits" description="Build a steady rhythm and keep a clear view of your recent check-ins." actionLabel="Add habit" onAction={openCreate} />
      <section aria-label="Habit summary" className="grid gap-3 sm:grid-cols-3">
        <Card padding="md" className="border-app bg-[#101010] [background-image:none]"><p className="text-sm text-muted">Total habits</p><p className="mt-2 text-2xl font-semibold text-app">{collection.query.data?.length ?? '—'}</p></Card>
        <Card padding="md" className="border-app bg-[#101010] [background-image:none]"><p className="text-sm text-muted">Active</p><p className="mt-2 text-2xl font-semibold text-app">{collection.query.isLoading ? '—' : activeCount}</p></Card>
        <Card padding="md" className="border-app bg-[#101010] [background-image:none]"><p className="text-sm text-muted">Today</p><p className="mt-2 text-2xl font-semibold text-app">{collection.query.data?.filter((habit) => (habit.checkIns ?? []).some((item) => dateKey(item.date) === todayKey)).length ?? '—'}</p></Card>
      </section>
      <CollectionState loading={collection.query.isLoading} error={collection.query.isError} empty={!collection.query.isLoading && !collection.query.isError && !collection.query.data?.length}>
        <section aria-label="Your habits" className="grid gap-4 lg:grid-cols-2">
          {(collection.query.data ?? []).map((habit) => {
            const checkIns = habit.checkIns ?? [];
            const checkedDates = new Set(checkIns.map((item) => dateKey(item.date)).filter(Boolean));
            const todayChecked = checkedDates.has(todayKey);
            const streak = getHabitStreak(checkIns.map((item) => item.date), today);
            const days = getRecentHabitDays(today);
            return <Card as="article" key={habit.id} padding="lg" className="border-app bg-[#101010] [background-image:none]">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0"><h2 className="truncate text-lg font-semibold text-app">{habit.title}</h2><div className="mt-3 flex flex-wrap gap-2"><Badge variant={habit.status === 'ACTIVE' ? 'status-active' : 'status-paused'}>{habit.status === 'ACTIVE' ? 'Active' : 'Archived'}</Badge><Badge variant="neutral">{habit.cadence.toLowerCase()}</Badge></div></div>
                <div className="flex gap-1"><Button type="button" variant="ghost" size="icon" aria-label={`Edit ${habit.title}`} onClick={() => openEdit(habit)}><Pencil size={16} /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Delete ${habit.title}`} disabled={collection.remove.isPending} onClick={() => collection.remove.mutate(habit.id)}><Trash2 size={16} /></Button></div>
              </div>
              <div className="mt-6 rounded-2xl border border-app bg-surface-soft/50 p-4">
                <div className="flex items-center justify-between gap-3"><p className="text-sm font-medium text-app">Last 7 days</p><p className="inline-flex items-center gap-1.5 text-sm font-semibold text-app"><Flame size={16} className={streak ? 'text-orange-400' : 'text-muted'} aria-hidden="true" /><span>{streak} day streak</span></p></div>
                <div className="mt-4 grid grid-cols-7 gap-2">
                  {days.map((day) => {
                    const key = day.toISOString().slice(0, 10);
                    const checked = checkedDates.has(key);
                    return <div key={key} className="grid justify-items-center gap-2">
                      <span className="text-[11px] font-medium text-muted">{day.toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' })}</span>
                      <span role="img" aria-label={`${day.toLocaleDateString(undefined, { weekday: 'long', timeZone: 'UTC' })}: ${checked ? 'checked in' : 'not checked in'}`} className={`grid size-8 place-items-center rounded-lg border ${checked ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-300' : 'border-app bg-surface text-muted'}`}>{checked ? <Check size={15} aria-hidden="true" /> : <span className="size-1 rounded-full bg-current" aria-hidden="true" />}</span>
                    </div>;
                  })}
                </div>
              </div>
              <Button type="button" variant={todayChecked ? 'outline' : 'primary'} className="mt-5 w-full rounded-full" disabled={todayChecked || checkIn.isPending || habit.status !== 'ACTIVE'} onClick={() => checkIn.mutate(habit.id)}>
                <Check size={16} aria-hidden="true" />{todayChecked ? 'Checked in today' : checkIn.isPending ? 'Saving check-in…' : 'Check in today'}
              </Button>
            </Card>;
          })}
        </section>
      </CollectionState>
      <Modal isOpen={isOpen} onClose={close} title={form.id ? 'Edit habit' : 'Create a habit'} subtitle="Set a rhythm you can return to." size="md" fullscreenOnMobile footer={<ModalActions pending={collection.save.isPending} onCancel={close} saveLabel={form.id ? 'Save habit' : 'Create habit'} formId="habit-form" />}>
        <form id="habit-form" onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
          <FormField label="Habit name" className="sm:col-span-2"><Input required maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="For example, read for 20 minutes" /></FormField>
          <FormField label="Cadence"><Select ariaLabel="Cadence" options={cadenceOptions} value={form.cadence} onChange={(cadence) => setForm({ ...form, cadence: cadence as HabitForm['cadence'] })} /></FormField>
          <FormField label="Status"><Select ariaLabel="Habit status" options={statusOptions} value={form.status} onChange={(status) => setForm({ ...form, status: status as HabitForm['status'] })} /></FormField>
        </form>
      </Modal>
    </div>
  </Layout>;
}
