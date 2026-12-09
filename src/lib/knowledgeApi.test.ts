import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './axios';
import { KNOWLEDGE_CATEGORIES, listKnowledgeArticles, listKnowledgeVersions, publishKnowledgeArticle, restoreKnowledgeVersion } from './knowledgeApi';

vi.mock('./axios', () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }));

describe('knowledge API client', () => {
  beforeEach(() => vi.clearAllMocks());

  it('passes supported filters and normalizes a paged response', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { items: [{ id: 'k1' }], total: 4, page: 2, limit: 20 } });
    await expect(listKnowledgeArticles({ q: 'delivery', locale: 'uz', category: 'FAQ', status: 'DRAFT', page: 2, limit: 20 }))
      .resolves.toEqual({ items: [{ id: 'k1' }], total: 4, page: 2, limit: 20 });
    expect(api.get).toHaveBeenCalledWith('/admin/ai-knowledge', {
      params: { q: 'delivery', locale: 'uz', category: 'FAQ', status: 'DRAFT', page: 2, limit: 20 },
    });
  });

  it('uses the backend category identifiers', () => {
    expect(KNOWLEDGE_CATEGORIES).toEqual([
      'ABOUT', 'HOW_IT_WORKS', 'ORDERS', 'PAYMENT', 'DELIVERY', 'RETURNS',
      'ACCOUNTS', 'CUSTOMER_SECURITY', 'CATALOG', 'FAQ', 'CONTACTS',
    ]);
  });

  it('sends the revision guard for privileged transitions and version restore', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { id: 'a/b', revision: 4 } });
    await publishKnowledgeArticle('a/b', 3);
    await restoreKnowledgeVersion('a/b', 3, 1);
    expect(api.post).toHaveBeenNthCalledWith(1, '/admin/ai-knowledge/a%2Fb/publish', { expectedRevision: 3 });
    expect(api.post).toHaveBeenNthCalledWith(2, '/admin/ai-knowledge/a%2Fb/restore', { expectedRevision: 3, sourceRevision: 1 });
  });

  it('loads paginated article versions using the version history endpoint', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { items: [{ revision: 2 }], total: 12, page: 2, limit: 10 } });
    await expect(listKnowledgeVersions('article-1', { page: 2, limit: 10 })).resolves.toEqual({
      items: [{ revision: 2 }], total: 12, page: 2, limit: 10,
    });
    expect(api.get).toHaveBeenCalledWith('/admin/ai-knowledge/article-1/versions', { params: { page: 2, limit: 10 } });
  });

  it('normalizes a legacy array response without inventing total counts', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [{ id: 'k1' }] });
    await expect(listKnowledgeArticles({ page: 1, limit: 10 })).resolves.toEqual({
      items: [{ id: 'k1' }], total: 1, page: 1, limit: 10,
    });
  });
});
