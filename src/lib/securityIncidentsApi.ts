import { api } from './axios';
import { z } from 'zod';

export const SECURITY_INCIDENT_STATUSES = ['OPEN', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE'] as const;
export type SecurityIncidentStatus = typeof SECURITY_INCIDENT_STATUSES[number];
export const SECURITY_INCIDENT_CATEGORIES = ['AUTHENTICATION_FAILURES', 'AUTHORIZATION_DENIALS', 'RATE_LIMIT_TRIGGERS', 'UNKNOWN_ROUTE_SCAN', 'RESOURCE_ID_PROBE', 'PRIVATE_RESOURCE_ENUMERATION'] as const;
export type SecurityIncidentCategory = typeof SECURITY_INCIDENT_CATEGORIES[number];
export const SECURITY_INCIDENT_SEVERITIES = ['INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type SecurityIncidentSeverity = typeof SECURITY_INCIDENT_SEVERITIES[number];
export const SECURITY_INCIDENT_SOURCE_TYPES = ['NETWORK', 'ACCOUNT', 'UNKNOWN'] as const;
export type SecurityIncidentSourceType = typeof SECURITY_INCIDENT_SOURCE_TYPES[number];

export interface SecurityIncident {
  id: string;
  category: string;
  severity: SecurityIncidentSeverity;
  sourceType: SecurityIncidentSourceType;
  status: SecurityIncidentStatus;
  routeTemplate: string | null;
  threshold: number;
  windowSeconds: number;
  detectedAt: string;
  updatedAt: string;
  revision: number;
}

export interface SecurityIncidentHistoryEntry {
  id: string;
  fromStatus: SecurityIncidentStatus | null;
  toStatus: SecurityIncidentStatus;
  actorId: string;
  createdAt: string;
  revision: number;
}

export interface SecurityIncidentsPage {
  items: SecurityIncident[];
  page: number;
  limit: number;
  total: number;
}

export interface SecurityIncidentUpdate {
  item: SecurityIncident;
  history: SecurityIncidentHistoryEntry[];
}

export interface SecurityIncidentTrend {
  days: number;
  from: string;
  to: string;
  timezone: 'UTC';
  items: Array<{ day: string; category: SecurityIncidentCategory; severity: SecurityIncidentSeverity; sourceType: SecurityIncidentSourceType; count: number }>;
}

export interface SecurityIncidentTrendParams {
  days: 7 | 30 | 90;
  status?: SecurityIncidentStatus;
  category?: SecurityIncidentCategory;
  severity?: SecurityIncidentSeverity;
  sourceType?: SecurityIncidentSourceType;
}

export interface SecurityIncidentListParams {
  page?: number;
  limit?: number;
  status?: SecurityIncidentStatus;
  category?: string;
  severity?: SecurityIncidentSeverity;
  sourceType?: SecurityIncidentSourceType;
}

export async function getSecurityIncidents(params: SecurityIncidentListParams = {}): Promise<SecurityIncidentsPage> {
  const { data } = await api.get<SecurityIncidentsPage>('/admin/security/incidents', { params });
  return data;
}

export async function getSecurityIncidentTrend(params: SecurityIncidentTrendParams): Promise<SecurityIncidentTrend> {
  const { data } = await api.get<SecurityIncidentTrend>('/admin/security/incidents/trend', { params });
  return data;
}

export interface ApiTrafficTelemetry {
  scope: 'frontend_and_backend_api';
  confidence: 'UNVERIFIED';
  timezone: 'UTC';
  retentionDays: number;
  frontendIngestionEnabled: boolean;
  items: Array<{ day: string; backendCounts: Record<string, string>; frontendCounts: Record<string, string> }>;
}

const API_TRAFFIC_FIELDS = ['total', 'rateLimited', 'OAI_SEARCH', 'GPT', 'CHATGPT_USER', 'GOOGLE', 'BING', 'CLAUDE_SEARCH', 'CLAUDE_USER', 'PERPLEXITY_SEARCH', 'PERPLEXITY_USER', 'OTHER_BOT', 'UNCLASSIFIED'] as const;
const trafficCountsSchema = z.record(z.string(), z.string().regex(/^(0|[1-9]\d{0,15})$/))
  .refine((counts) => Object.keys(counts).every((field) => API_TRAFFIC_FIELDS.includes(field as typeof API_TRAFFIC_FIELDS[number])));

export async function getApiTrafficTelemetry(): Promise<ApiTrafficTelemetry> {
  const { data } = await api.get<unknown>('/admin/security/incidents/api-traffic', { params: { days: 7 } });
  return z.object({
    scope: z.literal('frontend_and_backend_api'),
    confidence: z.literal('UNVERIFIED'),
    timezone: z.literal('UTC'),
    retentionDays: z.number().int().positive(),
    frontendIngestionEnabled: z.boolean(),
    items: z.array(z.object({
      day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      backendCounts: trafficCountsSchema,
      frontendCounts: trafficCountsSchema,
    }).strict()).max(30),
  }).parse(data);
}

export async function updateSecurityIncidentStatus(
  id: string,
  input: { expectedRevision: number; status: SecurityIncidentStatus },
): Promise<SecurityIncidentUpdate> {
  const { data } = await api.patch<SecurityIncidentUpdate>(
    `/admin/security/incidents/${encodeURIComponent(id)}/status`,
    input,
  );
  return data;
}
