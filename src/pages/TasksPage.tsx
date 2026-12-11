import { useState, type FormEvent } from 'react';
import { CalendarClock, Check, Circle, Clock3, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Badge, Button, Card, Input, Modal, Select, Textarea } from '../components/ui';
import { CollectionState, FormField, ModalActions, PersonalPageHeader } from '../components/personal/PersonalPageParts';
import { usePersonalCollection } from '../hooks/usePersonalCollection';
import { formatDate, handleFormSubmit, toLocalDateInput } from '../lib/personalPageUtils';
import { createTaskApi, deleteTaskApi, getTasksApi, updateTaskApi, type Task } from '../lib/tasksApi';

type TaskForm = { title: string; description: string; status: Task['status']; priority: Task['priority']; dueDate: string };
const emptyForm: TaskForm = { title: '', description: '', status: 'TODO', priority: 'MEDIUM', dueDate: '' };
const statusLabels: Record<Task['status'], string> = { TODO: 'To do', IN_PROGRESS: 'In progress', DONE: 'Done' };
const statusVariants: Record<Task['status'], 'neutral' | 'status-progress' | 'status-completed'> = { TODO: 'neutral', IN_PROGRESS: 'status-progress', DONE: 'status-completed' };
const priorityLabels: Record<Task['priority'], string> = { LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High' };
const priorityVariants: Record<Task['priority'], 'info' | 'warning' | 'priority-high'> = { LOW: 'info', MEDIUM: 'warning', HIGH: 'priority-high' };

export default function TasksPage() {
  const { query, save, remove } = usePersonalCollection<Task>('tasks', { list: getTasksApi, create: createTaskApi, update: updateTaskApi, remove: deleteTaskApi });
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskForm>(emptyForm);
  const tasks = query.data ?? [];
  const openTasks = tasks.filter((task) => task.status !== 'DONE');
  const close = () => { setIsOpen(false); setEditing(null); setForm(emptyForm); };
  const edit = (task: Task) => {
    setEditing(task);
    setForm({ title: task.title ?? '', description: task.description ?? '', status: task.status ?? 'TODO', priority: task.priority ?? 'MEDIUM', dueDate: toLocalDateInput(task.dueDate) });
    setIsOpen(true);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    handleFormSubmit(event, () => {
      const value: Partial<Task> = { title: form.title.trim(), description: form.description.trim() || null, status: form.status, priority: form.priority, dueDate: form.dueDate ? new Date(`${form.dueDate}T00:00:00`).toISOString() : null };
      save.mutate({ id: editing?.id, value }, { onSuccess: () => { toast.success(editing ? 'Task updated' : 'Task created'); close(); } });
    });
  };

  return <Layout title="Tasks">
    <div className="admin-page-full-width space-y-6">
      <PersonalPageHeader title="Tasks" description="Keep the next actions clear, prioritized, and easy to move forward." actionLabel="Add task" onAction={() => setIsOpen(true)} />
      <section aria-label="Task summary" className="grid gap-3 sm:grid-cols-3">
        <Card padding="md" className="border-app bg-surface"><p className="text-sm text-muted">Open tasks</p><strong className="mt-3 block text-3xl font-semibold text-app">{openTasks.length}</strong></Card>
        <Card padding="md" className="border-app bg-surface"><p className="text-sm text-muted">In progress</p><strong className="mt-3 block text-3xl font-semibold text-app">{tasks.filter((task) => task.status === 'IN_PROGRESS').length}</strong></Card>
        <Card padding="md" className="border-app bg-surface"><p className="text-sm text-muted">Completed</p><strong className="mt-3 block text-3xl font-semibold text-app">{tasks.filter((task) => task.status === 'DONE').length}</strong></Card>
      </section>
      <CollectionState loading={query.isLoading} error={query.isError} empty={false}>
        {tasks.length ? <section aria-label="Task list" className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {tasks.map((task) => {
            const status = task.status ?? 'TODO';
            const priority = task.priority ?? 'MEDIUM';
            return <Card as="article" key={task.id} padding="lg" className="flex h-full flex-col border-app bg-surface shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`mt-0.5 grid size-10 shrink-0 place-items-center rounded-2xl bg-violet-500/10 ${status === 'DONE' ? 'text-muted' : status === 'IN_PROGRESS' ? 'text-blue-300' : 'text-violet-700 dark:text-violet-300'}`}>
                    {status === 'DONE' ? <Check size={17} aria-hidden="true" /> : status === 'IN_PROGRESS' ? <Clock3 size={17} aria-hidden="true" /> : <Circle size={17} aria-hidden="true" />}
                  </span>
                  <div className="min-w-0">
                    <h2 className={`break-words text-lg font-semibold text-app ${status === 'DONE' ? 'line-through decoration-white/30' : ''}`}>{task.title || 'Untitled task'}</h2>
                    {task.description && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">{task.description}</p>}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${task.title}`} onClick={() => edit(task)}><Pencil size={16} aria-hidden="true" /></Button>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${task.title}`} disabled={remove.isPending} onClick={() => remove.mutate(task.id)}><Trash2 size={16} aria-hidden="true" /></Button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>
                <Badge variant={priorityVariants[priority]} dot>{priorityLabels[priority]}</Badge>
              </div>
              <div className="mt-5 flex flex-1 items-end border-t border-app pt-4">
                <p className="inline-flex items-center gap-2 text-sm text-muted"><CalendarClock size={15} aria-hidden="true" /><span>{task.dueDate ? formatDate(task.dueDate, { month: 'short', day: 'numeric' }) : 'No due date'}</span></p>
              </div>
            </Card>;
          })}
        </section> : <Card as="section" padding="lg" className="border-app bg-surface text-center [background-image:none]" aria-label="No tasks yet">
          <span className="mx-auto inline-flex rounded-2xl bg-violet-500/15 p-3 text-violet-700 dark:text-violet-300"><Check size={22} aria-hidden="true" /></span>
          <h2 className="mt-4 text-lg font-semibold text-app">A clear next step starts here</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">Add a task to prioritize what needs attention and keep the due date in view.</p>
          <Button type="button" variant="outline" className="mt-5 rounded-full" onClick={() => setIsOpen(true)}>Create your first task</Button>
        </Card>}
      </CollectionState>
    </div>
    <Modal isOpen={isOpen} onClose={close} title={editing ? 'Edit task' : 'Create a task'} subtitle="Add a focused next action and set its priority." size="md" fullscreenOnMobile>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <FormField label="Task title" className="sm:col-span-2"><Input required maxLength={200} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="What needs to get done?" /></FormField>
        <FormField label="Description" className="sm:col-span-2"><Textarea rows={3} maxLength={10000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Add a little context" /></FormField>
        <FormField label="Status"><Select ariaLabel="Status" value={form.status} options={[{ value: 'TODO', label: 'To do' }, { value: 'IN_PROGRESS', label: 'In progress' }, { value: 'DONE', label: 'Done' }]} onChange={(status) => setForm({ ...form, status: status as Task['status'] })} /></FormField>
        <FormField label="Priority"><Select ariaLabel="Priority" value={form.priority} options={[{ value: 'LOW', label: 'Low' }, { value: 'MEDIUM', label: 'Medium' }, { value: 'HIGH', label: 'High' }]} onChange={(priority) => setForm({ ...form, priority: priority as Task['priority'] })} /></FormField>
        <FormField label="Due date" className="sm:col-span-2"><Input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></FormField>
        <div className="flex justify-end gap-2 border-t border-app pt-4 sm:col-span-2"><ModalActions pending={save.isPending} onCancel={close} saveLabel={editing ? 'Save task' : 'Create task'} /></div>
      </form>
    </Modal>
  </Layout>;
}
