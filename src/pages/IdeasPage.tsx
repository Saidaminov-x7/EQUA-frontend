import { useState, type FormEvent } from 'react';
import { Lightbulb, Pencil, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Layout from '../components/Layout';
import { Button, Card, Input, Modal, Textarea } from '../components/ui';
import { CollectionState, FormField, PersonalPageHeader } from '../components/personal/PersonalPageParts';
import { usePersonalCollection } from '../hooks/usePersonalCollection';
import { createIdeaApi, deleteIdeaApi, getIdeasApi, updateIdeaApi, type Idea } from '../lib/ideasApi';

type IdeaDraft = { title: string; content: string };
const emptyDraft: IdeaDraft = { title: '', content: '' };

export default function IdeasPage() {
  const { query, save, remove } = usePersonalCollection('ideas', {
    list: getIdeasApi, create: createIdeaApi, update: updateIdeaApi, remove: deleteIdeaApi,
  });
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [draft, setDraft] = useState<IdeaDraft>(emptyDraft);
  const [openIdea, setOpenIdea] = useState<Idea | null>(null);
  const ideas = query.data ?? [];

  const closeForm = () => { setIsFormOpen(false); setEditingId(undefined); setDraft(emptyDraft); };
  const editIdea = (idea: Idea) => {
    setOpenIdea(null);
    setEditingId(idea.id);
    setDraft({ title: idea.title ?? '', content: idea.content ?? '' });
    setIsFormOpen(true);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate({ id: editingId, value: draft }, {
      onSuccess: () => { toast.success(editingId ? 'Idea updated' : 'Idea saved'); closeForm(); },
    });
  };

  return <Layout title="Ideas">
    <div className="admin-page-full-width space-y-6">
      <PersonalPageHeader title="Ideas" description="Capture a spark while it is fresh, then come back to develop it." actionLabel="Capture an idea" onAction={() => setIsFormOpen(true)} />
      <Card padding="md" className="flex items-center gap-3 border-app bg-[#101010]">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-500/10 text-amber-300"><Sparkles size={18} aria-hidden="true" /></span>
        <p className="text-sm text-muted">{ideas.length ? `${ideas.length} ${ideas.length === 1 ? 'idea' : 'ideas'} saved for later.` : 'Your idea board is ready when inspiration strikes.'}</p>
      </Card>

      <CollectionState loading={query.isLoading} error={query.isError} empty={!query.isLoading && !query.isError && ideas.length === 0}>
        <section aria-label="Saved ideas" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ideas.map((idea) => <Card as="article" key={idea.id} padding="lg" className="flex min-h-64 flex-col border-app bg-[#101010] shadow-card">
            <div className="flex items-start justify-between gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-500/10 text-amber-300"><Lightbulb size={18} aria-hidden="true" /></span>
              <div className="flex gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${idea.title}`} onClick={() => editIdea(idea)}><Pencil size={16} aria-hidden="true" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${idea.title}`} disabled={remove.isPending} onClick={() => remove.mutate(idea.id)}><Trash2 size={16} aria-hidden="true" /></Button>
              </div>
            </div>
            <h2 className="mt-4 break-words text-lg font-semibold text-app">{idea.title}</h2>
            <p className="mt-2 line-clamp-4 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-muted">{idea.content || 'No notes yet.'}</p>
            <Button type="button" variant="link" className="mt-4 self-start" onClick={() => setOpenIdea(idea)}>Open idea</Button>
          </Card>)}
        </section>
      </CollectionState>
    </div>

    <Modal isOpen={isFormOpen} onClose={closeForm} title={editingId ? 'Edit idea' : 'Capture an idea'} subtitle="Keep the useful details with your thought." closeLabel="Close idea form" size="lg" fullscreenOnMobile footer={<><Button type="button" variant="outline" className="rounded-full" onClick={closeForm}>Cancel</Button><Button type="submit" form="idea-form" variant="primary" className="rounded-full" disabled={save.isPending}>{save.isPending ? 'Saving…' : editingId ? 'Save idea' : 'Capture idea'}</Button></>}>
      <form id="idea-form" onSubmit={submit} className="grid gap-5">
        <FormField label="Title"><Input required maxLength={200} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder="Give the idea a short name" /></FormField>
        <FormField label="Notes"><Textarea required maxLength={50000} rows={8} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} placeholder="What is the idea? Add links, details, or a next step." /></FormField>
      </form>
    </Modal>

    <Modal isOpen={!!openIdea} onClose={() => setOpenIdea(null)} title={openIdea?.title ?? 'Idea'} subtitle="Saved idea" closeLabel="Close idea details" size="lg" footer={openIdea && <><Button type="button" variant="outline" className="rounded-full" onClick={() => setOpenIdea(null)}>Close</Button><Button type="button" variant="primary" className="rounded-full" onClick={() => editIdea(openIdea)}>Edit idea</Button></>}>
      <div className="whitespace-pre-wrap break-words text-sm leading-7 text-app">{openIdea?.content}</div>
    </Modal>
  </Layout>;
}
