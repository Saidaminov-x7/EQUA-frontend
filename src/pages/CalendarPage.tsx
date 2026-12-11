import { useState, type FormEvent } from 'react';
import { CalendarDays, Clock3, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Button, Card, Input, Modal, Textarea } from '../components/ui';
import { CollectionState, FormField, PersonalPageHeader } from '../components/personal/PersonalPageParts';
import { usePersonalCollection } from '../hooks/usePersonalCollection';
import { formatDate, toIsoDateTime, toLocalDateTime } from '../lib/personalPageUtils';
import { createCalendarEventApi, deleteCalendarEventApi, getCalendarEventsApi, updateCalendarEventApi, type CalendarEvent } from '../lib/calendarApi';

type EventDraft = { title: string; description: string; startsAt: string; endsAt: string };
const emptyDraft: EventDraft = { title: '', description: '', startsAt: '', endsAt: '' };
const formatTime = (value: string) => formatDate(value, { hour: 'numeric', minute: '2-digit' });

export default function CalendarPage() {
  const { query, save, remove } = usePersonalCollection('calendar', {
    list: getCalendarEventsApi, create: createCalendarEventApi, update: updateCalendarEventApi, remove: deleteCalendarEventApi,
  });
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [draft, setDraft] = useState<EventDraft>(emptyDraft);
  const [dateError, setDateError] = useState('');
  const events = [...(query.data ?? [])].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const closeForm = () => { setIsOpen(false); setEditingId(undefined); setDraft(emptyDraft); setDateError(''); };
  const editEvent = (event: CalendarEvent) => {
    setEditingId(event.id);
    setDraft({ title: event.title ?? '', description: event.description ?? '', startsAt: toLocalDateTime(event.startsAt), endsAt: toLocalDateTime(event.endsAt) });
    setDateError('');
    setIsOpen(true);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const startTime = new Date(draft.startsAt).getTime();
    const endTime = new Date(draft.endsAt).getTime();
    if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) {
      setDateError('The end time must be later than the start time.');
      return;
    }
    setDateError('');
    save.mutate({ id: editingId, value: { ...draft, startsAt: toIsoDateTime(draft.startsAt), endsAt: toIsoDateTime(draft.endsAt), description: draft.description || null } }, {
      onSuccess: () => { toast.success(editingId ? 'Event updated' : 'Event created'); closeForm(); },
    });
  };

  return <Layout title="Calendar">
    <div className="admin-page-full-width space-y-6">
      <PersonalPageHeader title="Calendar" description="See what is coming up and keep each event’s time and details close at hand." actionLabel="Add event" onAction={() => setIsOpen(true)} />
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card padding="lg" className="flex items-center gap-4 border-app bg-surface">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-violet-500/10 text-violet-700 dark:text-violet-300"><CalendarDays size={21} aria-hidden="true" /></span>
          <div><p className="text-sm text-muted">Events in your calendar</p><strong className="mt-1 block text-2xl text-app">{events.length}</strong></div>
        </Card>
        <Card padding="lg" className="flex items-center gap-4 border-app bg-surface">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-500/10 text-sky-700 dark:text-sky-300"><Clock3 size={21} aria-hidden="true" /></span>
          <div><p className="text-sm text-muted">Scheduled</p><strong className="mt-1 block text-2xl text-app">{events.length}</strong></div>
        </Card>
      </div>

      <CollectionState loading={query.isLoading} error={query.isError} empty={!query.isLoading && !query.isError && events.length === 0}>
        <section aria-label="Calendar events" className="space-y-3">
          {events.map((event) => {
            return <Card as="article" key={event.id} padding="md" className="grid gap-4 border-app bg-surface sm:grid-cols-[116px_minmax(0,1fr)_auto] sm:items-center">
              <div className="rounded-2xl bg-surface-soft px-4 py-3 text-center sm:text-left">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">{formatDate(event.startsAt, { weekday: 'short' })}</p>
                <p className="mt-1 text-xl font-semibold text-app">{formatDate(event.startsAt, { month: 'short', day: 'numeric' })}</p>
                <p className="mt-1 text-xs text-muted">{formatTime(event.startsAt)} – {formatTime(event.endsAt)}</p>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h2 className="break-words text-base font-semibold text-app">{event.title}</h2><span className="rounded-full bg-violet-500/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">Scheduled event</span></div>
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">{event.description || 'No description added.'}</p>
              </div>
              <div className="flex justify-end gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${event.title}`} onClick={() => editEvent(event)}><Pencil size={16} aria-hidden="true" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${event.title}`} disabled={remove.isPending} onClick={() => remove.mutate(event.id)}><Trash2 size={16} aria-hidden="true" /></Button>
              </div>
            </Card>;
          })}
        </section>
      </CollectionState>
    </div>

    <Modal isOpen={isOpen} onClose={closeForm} title={editingId ? 'Edit event' : 'New event'} subtitle="Choose when it starts and ends." closeLabel="Close event form" size="lg" fullscreenOnMobile footer={<><Button type="button" variant="outline" className="rounded-full" onClick={closeForm}>Cancel</Button><Button type="submit" form="calendar-event-form" variant="primary" className="rounded-full" disabled={save.isPending}>{save.isPending ? 'Saving…' : editingId ? 'Save event' : 'Create event'}</Button></>}>
      <form id="calendar-event-form" onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        <FormField label="Event title" className="sm:col-span-2"><Input required maxLength={200} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="e.g. Project review" /></FormField>
        <FormField label="Starts"><Input required type="datetime-local" value={draft.startsAt} onChange={(event) => { setDraft({ ...draft, startsAt: event.target.value }); setDateError(''); }} /></FormField>
        <FormField label="Ends"><Input required type="datetime-local" min={draft.startsAt || undefined} value={draft.endsAt} onChange={(event) => { setDraft({ ...draft, endsAt: event.target.value }); setDateError(''); }} /></FormField>
        {dateError && <p role="alert" className="sm:col-span-2 text-sm text-rose-400">{dateError}</p>}
        <FormField label="Description" className="sm:col-span-2"><Textarea rows={4} maxLength={10000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Add a note or agenda" /></FormField>
      </form>
    </Modal>
  </Layout>;
}
