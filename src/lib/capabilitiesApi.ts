import { api } from './axios';

export type AdminCapabilities = {
  goals: boolean;
  tasks: boolean;
  projects: boolean;
  habits: boolean;
  calendar: boolean;
  ideas: boolean;
  notes: boolean;
  timeTracking: boolean;
  learning: boolean;
};

export async function getAdminCapabilitiesApi(signal?: AbortSignal): Promise<AdminCapabilities> {
  const { data } = await api.get<AdminCapabilities>('/api/v1/capabilities', { signal });
  return data;
}
