import { api } from './axios';

export interface SecurityPolicySnapshot {
  revision: number;
  config: { adaptiveRateLimitEnabled: boolean; publicCrawlerDiscoveryEnabled: boolean };
  updatedAt: string;
  updatedById: string | null;
  scope: 'versioned_security_policy_registry';
  runtimeNote: string;
}

export interface SecurityPolicyVersion {
  revision: number;
  adaptiveRateLimitEnabled: boolean;
  publicCrawlerDiscoveryEnabled: boolean;
  action: 'INITIAL' | 'APPLIED' | 'RESTORED';
  reason: string;
  sourceRevision: number | null;
  createdAt: string;
  actor: { id: string; name: string } | null;
}

export interface SecurityPolicyPreview {
  current: SecurityPolicySnapshot;
  proposed: { adaptiveRateLimitEnabled: boolean; publicCrawlerDiscoveryEnabled: boolean };
  changes: Array<{ field: string; from: boolean; to: boolean }>;
  writesPerformed: false;
  scope: string;
}

export async function getSecurityPolicy(): Promise<SecurityPolicySnapshot> {
  const { data } = await api.get('/admin/security/policies');
  return data;
}

export interface SecurityPolicyConfig {
  adaptiveRateLimitEnabled: boolean;
  publicCrawlerDiscoveryEnabled: boolean;
}

export async function previewSecurityPolicy(config: SecurityPolicyConfig): Promise<SecurityPolicyPreview> {
  const { data } = await api.post('/admin/security/policies/preview', { config });
  return data;
}

export async function applySecurityPolicy(input: { expectedRevision: number; config: SecurityPolicyConfig; reason: string }): Promise<SecurityPolicySnapshot> {
  const { data } = await api.patch('/admin/security/policies', {
    expectedRevision: input.expectedRevision,
    config: input.config,
    reason: input.reason,
  });
  return data;
}

export async function getSecurityPolicyVersions(): Promise<{ items: SecurityPolicyVersion[]; page: number; limit: number; total: number }> {
  const { data } = await api.get('/admin/security/policies/versions', { params: { page: 1, limit: 50 } });
  return data;
}

export async function restoreSecurityPolicy(input: { sourceRevision: number; expectedRevision: number; reason: string }): Promise<SecurityPolicySnapshot> {
  const { data } = await api.post(`/admin/security/policies/versions/${input.sourceRevision}/restore`, {
    expectedRevision: input.expectedRevision,
    reason: input.reason,
  });
  return data;
}
