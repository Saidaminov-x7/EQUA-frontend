import { useMemo, useState, type FormEvent } from 'react';
import { Clock3, Pencil, Trash2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Button, Card, Input, Modal, Select } from '../components/ui';
import { PersonalPageHeader } from '../components/personal/PersonalPageParts';
import { createScheduleBlockApi, deleteScheduleBlockApi, getScheduleBlocksApi, updateScheduleBlockApi, type ScheduleBlock, type ScheduleBlockDraft } from '../lib/scheduleApi';
import { getScheduleBlockGeometry, layoutScheduleBlocks } from '../lib/scheduleLayout';

const weekdayKeys = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
const firstHour = 0;
const lastHour = 24;
const pixelsPerHour = 56;
const emptyDraft: ScheduleBlockDraft = { title: '', dayOfWeek: 0, startTime: '09:00', endTime: '10:00', category: '', color: '#8065f2' };
const minutes = (time: string) => { const [hour, minute] = time.split(':').map(Number); return hour * 60 + minute; };

export default function SchedulePage() {
  const { t } = useTranslation();
  const days = weekdayKeys.map((day) => t(`schedulePage.weekdays.${day}`));
  const dayNames = weekdayKeys.map((day) => t(`schedulePage.shortWeekdays.${day}`));
  const client = useQueryClient();
  const query = useQuery({ queryKey: ['schedule'], queryFn: getScheduleBlocksApi });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleBlock>();
  const [draft, setDraft] = useState<ScheduleBlockDraft>(emptyDraft);
  const [formError, setFormError] = useState('');
  const save = useMutation({
    mutationFn: (input: { id?: string; value: ScheduleBlockDraft }) => input.id ? updateScheduleBlockApi(input.id, input.value) : createScheduleBlockApi(input.value),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ['schedule'] }); toast.success(t(editing ? 'schedulePage.updated' : 'schedulePage.created')); closeForm(); },
    onError: () => setFormError(t('schedulePage.saveError')),
  });
  const remove = useMutation({ mutationFn: deleteScheduleBlockApi, onSuccess: () => { void client.invalidateQueries({ queryKey: ['schedule'] }); toast.success(t('schedulePage.deleted')); }, onError: () => toast.error(t('schedulePage.deleteError')) });
  const blocks = useMemo(() => [...(query.data ?? [])].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)), [query.data]);
  const positionedBlocks = useMemo(() => layoutScheduleBlocks(blocks), [blocks]);

  function closeForm() { setOpen(false); setEditing(undefined); setDraft(emptyDraft); setFormError(''); }
  function editBlock(block: ScheduleBlock) { setEditing(block); setDraft({ title: block.title, dayOfWeek: block.dayOfWeek, startTime: block.startTime, endTime: block.endTime, category: block.category ?? '', color: block.color ?? '#8065f2' }); setFormError(''); setOpen(true); }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (minutes(draft.endTime) <= minutes(draft.startTime)) { setFormError(t('schedulePage.invalidTime')); return; }
    setFormError('');
    save.mutate({ id: editing?.id, value: { ...draft, category: draft.category?.trim() || null, color: draft.color || null } });
  }

  return <Layout title={t('schedulePage.title')}>
    <div className="admin-page-full-width space-y-6">
      <PersonalPageHeader title={t('schedulePage.title')} description={t('schedulePage.description')} actionLabel={t('schedulePage.addBlock')} onAction={() => setOpen(true)} />
      <Card padding="md" className="border-app bg-[#101010]">
        <div className="mb-4 flex items-center gap-2 text-sm text-muted"><Clock3 size={16} aria-hidden="true" />{t('schedulePage.weekly')}</div>
        {query.isLoading ? <p role="status" className="py-8 text-center text-sm text-muted">{t('schedulePage.loading')}</p> : query.isError ? <div className="py-8 text-center"><p role="alert" className="text-sm text-rose-400">{t('schedulePage.loadError')}</p><Button type="button" variant="outline" className="mt-3" onClick={() => void query.refetch()}>{t('schedulePage.tryAgain')}</Button></div> : (
          <div className="overflow-x-auto">
            <div className="min-w-[980px]">
              <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-app">
                <div className="pb-3" />
                {dayNames.map((day, index) => <div key={day} className="border-l border-app px-2 pb-3 text-center text-xs font-semibold text-muted">{day}<span className="mt-1 block text-[10px] font-normal text-muted/70">{days[index]}</span></div>)}
              </div>
              <div className="relative grid grid-cols-[64px_repeat(7,minmax(0,1fr))]" style={{ gridTemplateRows: `repeat(${lastHour - firstHour}, ${pixelsPerHour}px)` }}>
                {Array.from({ length: lastHour - firstHour }, (_, index) => {
                  const hour = firstHour + index;
                  return <div key={`time-${hour}`} className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-app" style={{ gridColumn: '1 / -1', gridRow: index + 1 }}>
                    <span className="-mt-2 pr-3 text-right text-[10px] tabular-nums text-muted">{`${String(hour).padStart(2, '0')}:00`}</span>
                    {days.map((day) => <span key={`${day}-${hour}`} className="border-l border-app" />)}
                  </div>;
                })}
                {days.map((day, dayOfWeek) => <div key={`day-${dayOfWeek}`} role="group" aria-label={day} className="relative z-10" style={{ gridColumn: dayOfWeek + 2, gridRow: '1 / -1' }}>
                  {positionedBlocks.filter((block) => block.dayOfWeek === dayOfWeek).map((block) => {
                    const geometry = getScheduleBlockGeometry(block.startTime, block.endTime, pixelsPerHour);
                    const label = `${block.title}, ${day}, ${block.startTime} to ${block.endTime}${block.category ? `, ${block.category}` : ''}`;
                    return <article key={block.id} title={label} aria-label={label} className="absolute overflow-hidden border-l-[3px] bg-white/[.06] px-2 py-1 text-xs shadow-sm" style={{ left: `calc(${block.laneIndex * 100 / block.laneCount}% + 3px)`, width: `calc(${100 / block.laneCount}% - 6px)`, top: `${geometry.top}px`, height: `${geometry.height}px`, borderLeftColor: block.color ?? '#8065f2' }}>
                      {geometry.height >= 24 ? <strong className="block truncate leading-4 text-app">{block.title}</strong> : <span className="sr-only">{label}</span>}
                      {geometry.height >= 40 && <span className="mt-1 block truncate text-[10px] text-muted">{block.startTime}–{block.endTime}{block.category ? ` · ${block.category}` : ''}</span>}
                    </article>;
                  })}
                </div>)}
              </div>
              {blocks.length === 0 && <div className="border-t border-app py-5 text-center text-sm text-muted">{t('schedulePage.empty')}</div>}
              {blocks.length > 0 && <section aria-label="All schedule blocks" className="mt-6 space-y-2 border-t border-app pt-5">
                <h3 className="text-sm font-semibold text-app">{t('schedulePage.allBlocks')}</h3>
                {blocks.map((block) => <div key={block.id} className="flex flex-wrap items-center gap-3 border border-app px-3 py-2 text-sm">
                  <strong className="min-w-32 text-app">{block.title}</strong><span className="text-muted">{days[block.dayOfWeek]} · {block.startTime}–{block.endTime}{block.category ? ` · ${block.category}` : ''}</span>
                  <div className="ml-auto flex gap-1"><Button type="button" variant="ghost" size="icon" aria-label={`Edit ${block.title}`} onClick={() => editBlock(block)}><Pencil size={15} aria-hidden="true" /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Delete ${block.title}`} disabled={remove.isPending} onClick={() => remove.mutate(block.id)}><Trash2 size={15} aria-hidden="true" /></Button></div>
                </div>)}
              </section>}
            </div>
          </div>
        )}
      </Card>
    </div>
    <Modal isOpen={open} onClose={closeForm} title={editing ? t('schedulePage.editBlock') : t('schedulePage.newBlock')} subtitle={t('schedulePage.subtitle')} closeLabel={t('schedulePage.closeForm')} size="md" fullscreenOnMobile footer={<><Button type="button" variant="outline" onClick={closeForm}>{t('schedulePage.cancel')}</Button><Button type="submit" form="schedule-block-form" disabled={save.isPending}>{save.isPending ? t('schedulePage.saving') : editing ? t('schedulePage.saveBlock') : t('schedulePage.addBlock')}</Button></>}>
      <form id="schedule-block-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm text-app sm:col-span-2">{t('schedulePage.titleLabel')}<Input required maxLength={160} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="e.g. Deep work" /></label>
        <div className="grid gap-2 text-sm text-app sm:col-span-2"><span>{t('schedulePage.day')}</span><Select ariaLabel={t('schedulePage.day')} value={String(draft.dayOfWeek)} options={days.map((day, index) => ({ value: String(index), label: day }))} onChange={(value) => setDraft({ ...draft, dayOfWeek: Number(value) })} /></div>
        <label className="grid gap-2 text-sm text-app">{t('schedulePage.starts')}<Input type="time" required value={draft.startTime} onChange={(event) => setDraft({ ...draft, startTime: event.target.value })} /></label>
        <label className="grid gap-2 text-sm text-app">{t('schedulePage.ends')}<Input type="time" required value={draft.endTime} onChange={(event) => setDraft({ ...draft, endTime: event.target.value })} /></label>
        <label className="grid gap-2 text-sm text-app">{t('schedulePage.category')}<Input maxLength={80} value={draft.category ?? ''} onChange={(event) => setDraft({ ...draft, category: event.target.value })} placeholder={t('schedulePage.optional')} /></label>
        <label className="grid gap-2 text-sm text-app">{t('schedulePage.color')}<Input type="color" value={draft.color ?? '#8065f2'} onChange={(event) => setDraft({ ...draft, color: event.target.value })} /></label>
        {formError && <p className="sm:col-span-2 text-sm text-rose-400" role="alert">{formError}</p>}
      </form>
    </Modal>
  </Layout>;
}
