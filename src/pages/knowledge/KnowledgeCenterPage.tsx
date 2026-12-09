import { PageFrame } from '../../components/ui/PageFrame';
import { Table as SharedTable } from '../../components/ui/Table';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import { Archive, ArrowLeft, Check, Eye, FilePlus2, History, Pencil, RotateCcw, Send, ShieldCheck, X } from 'lucide-react';
import Layout from '../../components/Layout';
import { Badge, Button, Card, EmptyState, Input, Select, Textarea, FilterPanel } from '../../components/ui';
import { useAuthStore } from '../../store/authStore';
import { useDebounce } from '../../hooks/useDebounce';
import {
  archiveKnowledgeArticle, createKnowledgeArticle, getKnowledgeArticle,
  KNOWLEDGE_CATEGORIES, listKnowledgeArticles, listKnowledgeVersions,
  publishKnowledgeArticle, restoreKnowledgeVersion, submitKnowledgeArticle,
  unpublishKnowledgeArticle, updateKnowledgeArticle,
  type KnowledgeArticle, type KnowledgeArticleInput, type KnowledgeCategory,
  type KnowledgeLocale, type KnowledgeStatus,
} from '../../lib/knowledgeApi';

const LOCALES: KnowledgeLocale[] = ['ru', 'uz', 'en'];
const STATUSES: KnowledgeStatus[] = ['DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED'];
const PAGE_SIZE = 20;
const HISTORY_PAGE_SIZE = 10;
const SAFE_MARKDOWN_ELEMENTS = ['p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'strong', 'em', 'del', 'code', 'pre', 'hr', 'br'] as const;

type Draft = KnowledgeArticleInput;

export default function KnowledgeCenterPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const locale = i18n.language.startsWith('uz') ? 'uz' : i18n.language.startsWith('en') ? 'en' : 'ru';
  const isSuperAdmin = user?.adminRole === 'SUPER_ADMIN';
  const canEdit = isSuperAdmin || user?.adminRole === 'ADMIN';
  const [filterLocale, setFilterLocale] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [listPageDirection, setListPageDirection] = useState<'previous' | 'next' | null>(null);
  const [historyPageDirection, setHistoryPageDirection] = useState<'previous' | 'next' | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState('');

  const listQuery = useQuery({
    queryKey: ['admin', 'ai-knowledge', debouncedSearch, filterLocale, filterCategory, filterStatus, page],
    queryFn: () => listKnowledgeArticles({
      ...(debouncedSearch.trim() ? { q: debouncedSearch.trim() } : {}),
      ...(filterLocale ? { locale: filterLocale as KnowledgeLocale } : {}),
      ...(filterCategory ? { category: filterCategory as KnowledgeCategory } : {}),
      ...(filterStatus ? { status: filterStatus as KnowledgeStatus } : {}),
      page, limit: PAGE_SIZE,
    }),
  });
  const detailQuery = useQuery({
    queryKey: ['admin', 'ai-knowledge', 'detail', selectedId],
    queryFn: () => getKnowledgeArticle(selectedId!),
    enabled: Boolean(selectedId) && !creating,
  });
  const versionsQuery = useQuery({
    queryKey: ['admin', 'ai-knowledge', selectedId, 'versions', historyPage],
    queryFn: () => listKnowledgeVersions(selectedId!, { page: historyPage, limit: HISTORY_PAGE_SIZE }),
    enabled: Boolean(selectedId) && !creating,
  });
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { if (!listQuery.isFetching) setListPageDirection(null); }, [listQuery.isFetching]);
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { if (!versionsQuery.isFetching) setHistoryPageDirection(null); }, [versionsQuery.isFetching]);

  const invalidate = async (id?: string) => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'ai-knowledge'] });
    if (id) {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'ai-knowledge', 'detail', id] });
      await queryClient.invalidateQueries({ queryKey: ['admin', 'ai-knowledge', id, 'versions'] });
    }
  };

  const createMutation = useMutation({
    mutationFn: createKnowledgeArticle,
    onSuccess: async (article) => {
      await invalidate(article.id);
      setCreating(false); setEditing(false); setDraft(null); setSelectedId(article.id);
      toast.success(t('knowledge.created'));
    },
    onError: () => setFormError(t('knowledge.saveError')),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, value, revision }: { id: string; value: Draft; revision: number }) =>
      updateKnowledgeArticle(id, { ...value, expectedRevision: revision }),
    onSuccess: async (article) => {
      await invalidate(article.id); setEditing(false); setDraft(null); setFormError('');
      toast.success(t('knowledge.saved'));
    },
    onError: () => setFormError(t('knowledge.saveError')),
  });
  const transitionMutation = useMutation({
    mutationFn: async ({ article, action, sourceRevision }: { article: KnowledgeArticle; action: 'submit' | 'publish' | 'unpublish' | 'archive' | 'restore'; sourceRevision?: number }) => {
      if (action === 'submit') return submitKnowledgeArticle(article.id, article.revision);
      if (action === 'publish') return publishKnowledgeArticle(article.id, article.revision);
      if (action === 'unpublish') return unpublishKnowledgeArticle(article.id, article.revision);
      if (action === 'archive') return archiveKnowledgeArticle(article.id, article.revision);
      if (sourceRevision === undefined) throw new Error('A source revision is required to restore a version');
      return restoreKnowledgeVersion(article.id, article.revision, sourceRevision);
    },
    onSuccess: async (article) => { await invalidate(article.id); toast.success(t('knowledge.actionComplete')); },
    onError: () => toast.error(t('knowledge.actionError')),
  });

  const result = listQuery.data;
  const articles = result?.items ?? [];
  const article = detailQuery.data;
  const currentDraft = draft ?? (article ? toDraft(article) : null);
  const labels = (key: string) => t(`knowledge.${key}`);
  const categoryOptions = KNOWLEDGE_CATEGORIES.map((value) => ({ value, label: labels(`categories.${value}`) }));
  const statusOptions = STATUSES.map((value) => ({ value, label: labels(`statuses.${value}`) }));
  const localeOptions = LOCALES.map((value) => ({ value, label: labels(`locales.${value}`) }));

  function startCreate() {
    setSelectedId(null); setCreating(true); setEditing(true); setHistoryPage(1); setFormError('');
    setDraft({ category: 'GENERAL', locale: locale as KnowledgeLocale, title: '', slug: '', markdown: '' });
  }
  function openArticle(item: KnowledgeArticle) {
    setSelectedId(item.id); setCreating(false); setEditing(false); setDraft(null); setHistoryPage(1); setFormError('');
  }
  function startEdit() {
    if (!article || !canEdit || !['DRAFT', 'IN_REVIEW'].includes(article.status)) return;
    setDraft(toDraft(article)); setEditing(true); setFormError('');
  }
  function cancelEdit() {
    setEditing(false); setDraft(null); setFormError('');
    if (creating) { setCreating(false); setSelectedId(null); }
  }
  function save() {
    if (!currentDraft) return;
    if (!currentDraft.title.trim() || !currentDraft.slug.trim() || !currentDraft.markdown.trim()) {
      setFormError(t('knowledge.requiredFields')); return;
    }
    const normalized = { ...currentDraft, title: currentDraft.title.trim(), slug: currentDraft.slug.trim(), markdown: currentDraft.markdown.trim() };
    if (creating) createMutation.mutate(normalized);
    else if (article) updateMutation.mutate({ id: article.id, value: normalized, revision: article.revision });
  }
  function transition(action: 'submit' | 'publish' | 'unpublish' | 'archive') {
    if (!article) return;
    const confirmKey = action === 'submit' ? 'confirmSubmit' : action === 'publish' ? 'confirmPublish' : action === 'unpublish' ? 'confirmUnpublish' : 'confirmArchive';
    if (window.confirm(t(`knowledge.${confirmKey}`, { title: article.title }))) transitionMutation.mutate({ article, action });
  }
  function restore(sourceRevision: number) {
    if (!article || !isSuperAdmin) return;
    if (window.confirm(t('knowledge.confirmRestore', { revision: sourceRevision }))) {
      transitionMutation.mutate({ article, action: 'restore', sourceRevision });
    }
  }

  return (
    <Layout title={t('knowledge.title')}>
      <PageFrame className="min-w-0 space-y-5 pb-12">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-app">{t('knowledge.title')}</h1>
            <p className="mt-1 text-sm text-muted">{t('knowledge.subtitle')}</p>
          </div>
          {!selectedId && !creating && canEdit && <Button type="button" onClick={startCreate} leftIcon={<FilePlus2 size={16} />}>{t('knowledge.create')}</Button>}
        </div>

        {selectedId || creating ? (
          <section className="min-w-0 space-y-5" aria-label={t('knowledge.editor')}>
            <Button type="button" variant="ghost" onClick={() => { setSelectedId(null); setCreating(false); setEditing(false); setDraft(null); }} leftIcon={<ArrowLeft size={16} />}>{t('knowledge.backToList')}</Button>
            {creating ? null : detailQuery.isLoading ? <p role="status" className="py-8 text-center text-muted">{t('knowledge.loading')}</p> : detailQuery.isError ? (
              <Card as="section" padding="sm" role="alert" className="space-y-3 border-red-500/40 text-sm text-red-600"><p>{t('knowledge.loadError')}</p><Button type="button" variant="outline" onClick={() => void detailQuery.refetch()} loading={detailQuery.isRefetching} loadingLabel={t('common.loading')}>{t('common.retry')}</Button></Card>
            ) : article && currentDraft ? (
              <>
                <Card className="min-w-0 space-y-4">
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><h2 className="break-words text-lg font-semibold text-app">{article.title}</h2><Badge variant={statusVariant(article.status)}>{labels(`statuses.${article.status}`)}</Badge><span className="text-xs text-muted">{t('knowledge.revision', { revision: article.revision })}</span></div>
                      {article.publicUrl && <a href={article.publicUrl} target="_blank" rel="noreferrer" className="mt-1 block break-all text-sm text-primary-600 underline">{article.publicUrl}</a>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!editing && canEdit && ['DRAFT', 'IN_REVIEW'].includes(article.status) && <Button type="button" variant="outline" onClick={startEdit} leftIcon={<Pencil size={15} />}>{t('common.edit')}</Button>}
                      {!editing && canEdit && article.status === 'DRAFT' && <Button type="button" onClick={() => transition('submit')} loading={transitionMutation.isPending && transitionMutation.variables?.action === 'submit'} loadingLabel={t('common.loading')} disabled={transitionMutation.isPending} leftIcon={<Send size={15} />}>{t('knowledge.submit')}</Button>}
                      {!editing && isSuperAdmin && article.status === 'IN_REVIEW' && <Button type="button" onClick={() => transition('publish')} loading={transitionMutation.isPending && transitionMutation.variables?.action === 'publish'} loadingLabel={t('common.loading')} disabled={transitionMutation.isPending} leftIcon={<Check size={15} />}>{t('knowledge.publish')}</Button>}
                      {!editing && isSuperAdmin && article.status === 'PUBLISHED' && <Button type="button" variant="outline" onClick={() => transition('unpublish')} loading={transitionMutation.isPending && transitionMutation.variables?.action === 'unpublish'} loadingLabel={t('common.loading')} disabled={transitionMutation.isPending}>{t('knowledge.unpublish')}</Button>}
                      {!editing && isSuperAdmin && article.status !== 'ARCHIVED' && <Button type="button" variant="outline" onClick={() => transition('archive')} loading={transitionMutation.isPending && transitionMutation.variables?.action === 'archive'} loadingLabel={t('common.loading')} disabled={transitionMutation.isPending} leftIcon={<Archive size={15} />}>{t('knowledge.archive')}</Button>}
                    </div>
                  </div>
                  {editing ? (
                    <div className="grid min-w-0 gap-4">
                      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                        <Select label={t('knowledge.category')} value={currentDraft.category} options={categoryOptions} onChange={(value) => updateDraft(setDraft, currentDraft, 'category', value as KnowledgeCategory)} />
                        <Select label={t('knowledge.locale')} value={currentDraft.locale} options={localeOptions} onChange={(value) => updateDraft(setDraft, currentDraft, 'locale', value as KnowledgeLocale)} />
                      </div>
                      <Input label={t('knowledge.articleTitle')} value={currentDraft.title} maxLength={180} onChange={(event) => updateDraft(setDraft, currentDraft, 'title', event.target.value)} />
                      <Input label={t('knowledge.slug')} value={currentDraft.slug} maxLength={180} onChange={(event) => updateDraft(setDraft, currentDraft, 'slug', event.target.value)} helperText={t('knowledge.slugHint')} />
                      <Textarea label={t('knowledge.markdown')} value={currentDraft.markdown} rows={12} maxLength={50000} autoResize={false} onChange={(event) => updateDraft(setDraft, currentDraft, 'markdown', event.target.value)} helperText={t('knowledge.markdownHint')} />
                      <Card as="section" padding="sm" className="min-w-0" aria-label={t('knowledge.preview')}>
                        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-app"><Eye size={16} />{t('knowledge.preview')}</div>
                        <MarkdownPreview markdown={currentDraft.markdown} />
                      </Card>
                      {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={cancelEdit} leftIcon={<X size={15} />}>{t('common.cancel')}</Button>
                        <Button type="button" onClick={save} loading={createMutation.isPending || updateMutation.isPending} loadingLabel={t('knowledge.saving')} disabled={createMutation.isPending || updateMutation.isPending}>{t('common.save')}</Button>
                      </div>
                    </div>
                  ) : <MarkdownPreview markdown={article.markdown} />}
                </Card>

                {!creating && <Card className="min-w-0 space-y-3">
                  <h3 className="flex items-center gap-2 font-semibold text-app"><History size={16} />{t('knowledge.history')}</h3>
                  {versionsQuery.isLoading ? <p role="status" className="text-sm text-muted">{t('knowledge.loading')}</p> : versionsQuery.isError ? <p role="alert" className="text-sm text-red-600">{t('knowledge.historyError')}</p> : !versionsQuery.data?.items.length ? <EmptyState title={t('knowledge.noHistory')} icon={null} className="border-0 p-0 text-sm" /> : (
                    <ol className="divide-y divide-app">
                      {versionsQuery.data.items.map((version) => <li key={version.revision} className="flex min-w-0 flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1"><p className="font-medium text-app">{t('knowledge.revision', { revision: version.revision })} · {version.title}</p><p className="text-xs text-muted">{labels(`statuses.${version.status}`)}{version.author?.name ? ` · ${version.author.name}` : ''}{version.createdAt ? ` · ${new Date(version.createdAt).toLocaleString(locale)}` : ''}</p><details className="mt-2 text-sm"><summary className="w-fit cursor-pointer text-primary-600 underline">{t('knowledge.viewVersion')}</summary><Card as="section" padding="sm" className="mt-2"><MarkdownPreview markdown={version.markdown} /></Card></details></div>
                        {isSuperAdmin && version.revision !== article.revision && <Button type="button" variant="outline" onClick={() => restore(version.revision)} loading={transitionMutation.isPending && transitionMutation.variables?.action === 'restore' && transitionMutation.variables.sourceRevision === version.revision} loadingLabel={t('common.loading')} disabled={transitionMutation.isPending} leftIcon={<RotateCcw size={15} />}>{t('knowledge.restore')}</Button>}
                      </li>)}
                    </ol>
                  )}
                  {!!versionsQuery.data?.total && <div className="flex items-center justify-end gap-2"><Button type="button" variant="outline" disabled={historyPage <= 1 || versionsQuery.isFetching} loading={versionsQuery.isFetching && historyPageDirection === 'previous'} loadingLabel={t('common.loading')} onClick={() => { setHistoryPageDirection('previous'); setHistoryPage((value) => Math.max(1, value - 1)); }}>{t('common.previous')}</Button><span aria-live="polite">{historyPage} / {Math.max(1, Math.ceil(versionsQuery.data.total / HISTORY_PAGE_SIZE))}</span><Button type="button" variant="outline" disabled={historyPage >= Math.ceil(versionsQuery.data.total / HISTORY_PAGE_SIZE) || versionsQuery.isFetching} loading={versionsQuery.isFetching && historyPageDirection === 'next'} loadingLabel={t('common.loading')} onClick={() => { setHistoryPageDirection('next'); setHistoryPage((value) => value + 1); }}>{t('common.next')}</Button></div>}
                </Card>}
              </>
            ) : null}
            {creating && currentDraft && <Card className="min-w-0 space-y-4">
              <h2 className="font-semibold text-app">{t('knowledge.create')}</h2>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <Select label={t('knowledge.category')} value={currentDraft.category} options={categoryOptions} onChange={(value) => updateDraft(setDraft, currentDraft, 'category', value as KnowledgeCategory)} />
                <Select label={t('knowledge.locale')} value={currentDraft.locale} options={localeOptions} onChange={(value) => updateDraft(setDraft, currentDraft, 'locale', value as KnowledgeLocale)} />
              </div>
              <Input label={t('knowledge.articleTitle')} value={currentDraft.title} maxLength={180} onChange={(event) => updateDraft(setDraft, currentDraft, 'title', event.target.value)} />
              <Input label={t('knowledge.slug')} value={currentDraft.slug} maxLength={180} onChange={(event) => updateDraft(setDraft, currentDraft, 'slug', event.target.value)} helperText={t('knowledge.slugHint')} />
              <Textarea label={t('knowledge.markdown')} value={currentDraft.markdown} rows={12} maxLength={50000} autoResize={false} onChange={(event) => updateDraft(setDraft, currentDraft, 'markdown', event.target.value)} helperText={t('knowledge.markdownHint')} />
              <Card as="section" padding="sm" className="min-w-0"><div className="mb-3 flex items-center gap-2 text-sm font-semibold text-app"><Eye size={16} />{t('knowledge.preview')}</div><MarkdownPreview markdown={currentDraft.markdown} /></Card>
              {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
              <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="ghost" onClick={cancelEdit} disabled={createMutation.isPending}>{t('common.cancel')}</Button><Button type="button" onClick={save} loading={createMutation.isPending} loadingLabel={t('knowledge.saving')} disabled={createMutation.isPending}>{t('common.save')}</Button></div>
            </Card>}
          </section>
        ) : (
          <>
            <FilterPanel className="sm:grid-cols-2 lg:grid-cols-4">
              <Input label={t('knowledge.search')} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
              <Select label={t('knowledge.locale')} value={filterLocale} options={localeOptions} clearable placeholder={t('knowledge.allLocales')} onChange={(value) => { setFilterLocale(value); setPage(1); }} />
              <Select label={t('knowledge.category')} value={filterCategory} options={categoryOptions} clearable placeholder={t('knowledge.allCategories')} onChange={(value) => { setFilterCategory(value); setPage(1); }} />
              <Select label={t('knowledge.status')} value={filterStatus} options={statusOptions} clearable placeholder={t('knowledge.allStatuses')} onChange={(value) => { setFilterStatus(value); setPage(1); }} />
            </FilterPanel>
            {listQuery.isLoading ? <Card className="py-12 text-center text-sm text-muted" role="status">{t('knowledge.loading')}</Card> : listQuery.isError ? (
              <Card as="section" padding="sm" role="alert" className="space-y-3 border-red-500/40 text-sm text-red-600"><p>{t('knowledge.loadError')}</p><Button type="button" variant="outline" onClick={() => void listQuery.refetch()} loading={listQuery.isRefetching} loadingLabel={t('common.loading')}>{t('common.retry')}</Button></Card>
            ) : articles.length === 0 ? <EmptyState title={t('knowledge.empty')} description={debouncedSearch ? t('knowledge.noSearchResults') : t('knowledge.emptyHint')} /> : (
              <div className="overflow-x-auto rounded border border-app bg-surface">
                <SharedTable className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-app bg-surface-secondary text-xs font-semibold text-muted"><tr><th className="px-4 py-3">{t('knowledge.articleTitle')}</th><th className="px-4 py-3">{t('knowledge.category')}</th><th className="px-4 py-3">{t('knowledge.locale')}</th><th className="px-4 py-3">{t('knowledge.status')}</th><th className="px-4 py-3">{t('knowledge.revisionShort')}</th><th className="px-4 py-3">{t('knowledge.updatedAt')}</th></tr></thead>
                  <tbody className="divide-y divide-app">{articles.map((item) => <tr key={item.id} className="hover:bg-surface-secondary">
                    <td className="max-w-[320px] px-4 py-3"><Button variant="ghost" type="button" onClick={() => openArticle(item)} className="break-words text-left font-medium text-primary-600 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">{item.title}</Button><span className="mt-1 block truncate text-xs text-muted">/{item.slug}</span></td>
                    <td className="px-4 py-3">{labels(`categories.${item.category}`)}</td><td className="px-4 py-3">{labels(`locales.${item.locale}`)}</td><td className="px-4 py-3"><Badge variant={statusVariant(item.status)}>{labels(`statuses.${item.status}`)}</Badge></td><td className="px-4 py-3">{item.revision}</td><td className="whitespace-nowrap px-4 py-3 text-xs text-muted">{item.updatedAt ? new Date(item.updatedAt).toLocaleString(locale) : '—'}</td>
                  </tr>)}</tbody>
                </SharedTable>
                <div className="flex flex-col gap-2 border-t border-app p-3 text-sm sm:flex-row sm:items-center sm:justify-between"><span className="text-muted">{t('knowledge.total', { count: result?.total ?? 0 })}</span><div className="flex items-center gap-2"><Button type="button" variant="outline" disabled={page <= 1 || listQuery.isFetching} loading={listQuery.isFetching && listPageDirection === 'previous'} loadingLabel={t('common.loading')} onClick={() => { setListPageDirection('previous'); setPage((value) => Math.max(1, value - 1)); }}>{t('common.previous')}</Button><span aria-live="polite">{page} / {Math.max(1, Math.ceil((result?.total ?? 0) / PAGE_SIZE))}</span><Button type="button" variant="outline" disabled={page >= Math.ceil((result?.total ?? 0) / PAGE_SIZE) || listQuery.isFetching} loading={listQuery.isFetching && listPageDirection === 'next'} loadingLabel={t('common.loading')} onClick={() => { setListPageDirection('next'); setPage((value) => value + 1); }}>{t('common.next')}</Button></div></div>
              </div>
            )}
          </>
        )}
        <p className="flex items-center gap-2 text-xs text-muted"><ShieldCheck size={14} />{t('knowledge.permissionNote')}</p>
      </PageFrame>
    </Layout>
  );
}

function toDraft(article: KnowledgeArticle): Draft {
  return { category: article.category, locale: article.locale, title: article.title, slug: article.slug, markdown: article.markdown };
}

function statusVariant(status: KnowledgeStatus): 'neutral' | 'warning' | 'success' {
  if (status === 'PUBLISHED') return 'success';
  if (status === 'IN_REVIEW') return 'warning';
  return 'neutral';
}

function updateDraft<K extends keyof Draft>(setDraft: (value: Draft | null) => void, current: Draft, key: K, value: Draft[K]) {
  setDraft({ ...current, [key]: value });
}

function MarkdownPreview({ markdown }: { markdown: string }) {
  if (!markdown.trim()) return <p className="text-sm text-muted">—</p>;
  return <div className="min-w-0 break-words text-sm leading-6 text-app [&_h1]:mb-3 [&_h1]:mt-5 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal [&_p]:mb-3 [&_pre]:overflow-x-auto [&_pre]:bg-surface-secondary [&_pre]:p-3">
    <ReactMarkdown allowedElements={SAFE_MARKDOWN_ELEMENTS as unknown as string[]} skipHtml unwrapDisallowed>{markdown}</ReactMarkdown>
  </div>;
}
