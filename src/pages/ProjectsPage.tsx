import { useState, type FormEvent } from 'react';
import { FolderKanban, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Badge, Button, Card, Input, Modal, Select, Textarea } from '../components/ui';
import { CollectionState, FormField, PersonalPageHeader } from '../components/personal/PersonalPageParts';
import { usePersonalCollection } from '../hooks/usePersonalCollection';
import { createProjectApi, deleteProjectApi, getProjectsApi, updateProjectApi, type Project } from '../lib/projectsApi';

type ProjectStatus = Project['status'];
type ProjectDraft = { name: string; description: string; status: ProjectStatus };
const emptyDraft: ProjectDraft = { name: '', description: '', status: 'PLANNING' };
const statusOptions = [
  { value: 'PLANNING', label: 'Planning' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'ON_HOLD', label: 'On hold' },
  { value: 'COMPLETED', label: 'Completed' },
];
const statusStyle: Record<ProjectStatus, { label: string; variant: 'success' | 'info' | 'status-active' | 'status-completed' | 'status-paused' }> = {
  PLANNING: { label: 'Planning', variant: 'info' },
  ACTIVE: { label: 'Active', variant: 'status-active' },
  ON_HOLD: { label: 'On hold', variant: 'status-paused' },
  COMPLETED: { label: 'Completed', variant: 'status-completed' },
};

export default function ProjectsPage() {
  const { query, save, remove } = usePersonalCollection('projects', {
    list: getProjectsApi, create: createProjectApi, update: updateProjectApi, remove: deleteProjectApi,
  });
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [draft, setDraft] = useState<ProjectDraft>(emptyDraft);
  const projects = query.data ?? [];
  const activeCount = projects.filter((project) => project.status === 'ACTIVE').length;
  const completedCount = projects.filter((project) => project.status === 'COMPLETED').length;

  const closeForm = () => { setIsOpen(false); setEditingId(undefined); setDraft(emptyDraft); };
  const editProject = (project: Project) => {
    setEditingId(project.id);
    setDraft({ name: project.name, description: project.description ?? '', status: project.status });
    setIsOpen(true);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate({ id: editingId, value: { ...draft, description: draft.description || null } }, {
      onSuccess: () => { toast.success(editingId ? 'Project updated' : 'Project created'); closeForm(); },
    });
  };

  return <Layout title="Projects">
    <div className="admin-page-full-width space-y-6">
      <PersonalPageHeader title="Projects" description="Keep your active work and longer efforts organized in one place." actionLabel="Add project" onAction={() => setIsOpen(true)} />

      <section aria-label="Project overview" className="grid gap-3 sm:grid-cols-3">
        <Card padding="md" className="border-app bg-surface"><p className="text-sm text-muted">All projects</p><strong className="mt-2 block text-2xl text-app">{projects.length}</strong></Card>
        <Card padding="md" className="border-app bg-surface"><p className="text-sm text-muted">In progress</p><strong className="mt-2 block text-2xl text-app">{activeCount}</strong></Card>
        <Card padding="md" className="border-app bg-surface"><p className="text-sm text-muted">Completed</p><strong className="mt-2 block text-2xl text-app">{completedCount}</strong></Card>
      </section>

      <CollectionState loading={query.isLoading} error={query.isError} empty={!query.isLoading && !query.isError && projects.length === 0}>
        <section aria-label="Projects" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const status = statusStyle[project.status] ?? statusStyle.PLANNING;
            return <Card as="article" key={project.id} padding="lg" className="flex min-h-52 flex-col border-app bg-surface shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-violet-500/10 text-violet-700 dark:text-violet-300"><FolderKanban size={18} aria-hidden="true" /></span>
                  <div className="min-w-0"><h2 className="break-words text-lg font-semibold text-app">{project.name}</h2><Badge className="mt-2" variant={status.variant}>{status.label}</Badge></div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${project.name}`} onClick={() => editProject(project)}><Pencil size={16} aria-hidden="true" /></Button>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${project.name}`} disabled={remove.isPending} onClick={() => remove.mutate(project.id)}><Trash2 size={16} aria-hidden="true" /></Button>
                </div>
              </div>
              <p className="mt-5 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-muted">{project.description || 'No description yet.'}</p>
            </Card>;
          })}
        </section>
      </CollectionState>
    </div>

    <Modal isOpen={isOpen} onClose={closeForm} title={editingId ? 'Edit project' : 'New project'} subtitle="Give this effort a name and a clear status." closeLabel="Close project form" size="md" fullscreenOnMobile footer={<><Button type="button" variant="outline" className="rounded-full" onClick={closeForm}>Cancel</Button><Button type="submit" form="project-form" variant="primary" className="rounded-full" disabled={save.isPending}>{save.isPending ? 'Saving…' : editingId ? 'Save project' : 'Create project'}</Button></>}>
      <form id="project-form" onSubmit={submit} className="grid gap-5">
        <FormField label="Project name"><Input required maxLength={160} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="e.g. Summer launch" /></FormField>
        <FormField label="Description"><Textarea rows={4} maxLength={10000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="What does this project include?" /></FormField>
        <FormField label="Status"><Select ariaLabel="Project status" value={draft.status} onChange={(status) => setDraft({ ...draft, status: status as ProjectStatus })} options={statusOptions} /></FormField>
      </form>
    </Modal>
  </Layout>;
}
