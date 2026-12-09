import { api } from './axios';

export type KnowledgeStatus = 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED' | 'ARCHIVED';

export const KNOWLEDGE_CATEGORIES = [
  'ABOUT', 'HOW_IT_WORKS', 'ORDERS', 'PAYMENT', 'DELIVERY', 'RETURNS',
  'ACCOUNTS', 'CUSTOMER_SECURITY', 'CATALOG', 'FAQ', 'CONTACTS',
] as const;
export type KnowledgeCategory = typeof KNOWLEDGE_CATEGORIES[number];
export type KnowledgeLocale = 'ru' | 'uz' | 'en';

export interface KnowledgeArticle {
  id: string;
  category: KnowledgeCategory;
  locale: KnowledgeLocale;
  title: string;
  slug: string;
  markdown: string;
  status: KnowledgeStatus;
  revision: number;
  publicUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string | null;
  author?: { id: string; name: string } | null;
  updatedBy?: { id: string; name: string } | null;
}

export interface KnowledgeVersion {
  revision: number;
  category: KnowledgeCategory;
  locale: KnowledgeLocale;
  title: string;
  slug: string;
  markdown: string;
  status: KnowledgeStatus;
  createdAt?: string;
  author?: { id: string; name: string } | null;
}

export interface KnowledgeListParams {
  q?: string;
  locale?: KnowledgeLocale;
  category?: KnowledgeCategory;
  status?: KnowledgeStatus;
  page?: number;
  limit?: number;
}

export interface KnowledgeListResult {
  items: KnowledgeArticle[];
  total: number;
  page: number;
  limit: number;
}

export type KnowledgeArticleInput = Pick<KnowledgeArticle, 'category' | 'locale' | 'title' | 'slug' | 'markdown'>;
export type KnowledgeArticlePatch = Partial<KnowledgeArticleInput> & { expectedRevision: number };

function normalizeList(data: unknown, params: KnowledgeListParams = {}): KnowledgeListResult {
  if (Array.isArray(data)) {
    return { items: data as KnowledgeArticle[], total: data.length, page: params.page ?? 1, limit: params.limit ?? data.length };
  }
  const result = data as Partial<KnowledgeListResult> | null;
  return {
    items: Array.isArray(result?.items) ? result.items : [],
    total: typeof result?.total === 'number' ? result.total : (result?.items?.length ?? 0),
    page: typeof result?.page === 'number' ? result.page : (params.page ?? 1),
    limit: typeof result?.limit === 'number' ? result.limit : (params.limit ?? 20),
  };
}

export async function listKnowledgeArticles(params: KnowledgeListParams = {}): Promise<KnowledgeListResult> {
  const { data } = await api.get('/admin/ai-knowledge', { params });
  return normalizeList(data, params);
}

export async function createKnowledgeArticle(input: KnowledgeArticleInput): Promise<KnowledgeArticle> {
  const { data } = await api.post('/admin/ai-knowledge', input);
  return data;
}

export async function getKnowledgeArticle(id: string): Promise<KnowledgeArticle> {
  const { data } = await api.get(`/admin/ai-knowledge/${encodeURIComponent(id)}`);
  return data;
}

export async function updateKnowledgeArticle(id: string, input: KnowledgeArticlePatch): Promise<KnowledgeArticle> {
  const { data } = await api.patch(`/admin/ai-knowledge/${encodeURIComponent(id)}`, input);
  return data;
}

export interface KnowledgeVersionsResult {
  items: KnowledgeVersion[];
  total: number;
  page: number;
  limit: number;
}

export async function listKnowledgeVersions(id: string, params: { page?: number; limit?: number } = {}): Promise<KnowledgeVersionsResult> {
  const { data } = await api.get(`/admin/ai-knowledge/${encodeURIComponent(id)}/versions`, { params });
  if (Array.isArray(data)) return { items: data, total: data.length, page: params.page ?? 1, limit: params.limit ?? data.length };
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    total: typeof data?.total === 'number' ? data.total : (data?.items?.length ?? 0),
    page: typeof data?.page === 'number' ? data.page : (params.page ?? 1),
    limit: typeof data?.limit === 'number' ? data.limit : (params.limit ?? 20),
  };
}

export async function submitKnowledgeArticle(id: string, expectedRevision: number): Promise<KnowledgeArticle> {
  const { data } = await api.post(`/admin/ai-knowledge/${encodeURIComponent(id)}/submit`, { expectedRevision });
  return data;
}

export async function publishKnowledgeArticle(id: string, expectedRevision: number): Promise<KnowledgeArticle> {
  const { data } = await api.post(`/admin/ai-knowledge/${encodeURIComponent(id)}/publish`, { expectedRevision });
  return data;
}

export async function unpublishKnowledgeArticle(id: string, expectedRevision: number): Promise<KnowledgeArticle> {
  const { data } = await api.post(`/admin/ai-knowledge/${encodeURIComponent(id)}/unpublish`, { expectedRevision });
  return data;
}

export async function archiveKnowledgeArticle(id: string, expectedRevision: number): Promise<KnowledgeArticle> {
  const { data } = await api.post(`/admin/ai-knowledge/${encodeURIComponent(id)}/archive`, { expectedRevision });
  return data;
}

export async function restoreKnowledgeVersion(id: string, expectedRevision: number, sourceRevision: number): Promise<KnowledgeArticle> {
  const { data } = await api.post(`/admin/ai-knowledge/${encodeURIComponent(id)}/restore`, { expectedRevision, sourceRevision });
  return data;
}
