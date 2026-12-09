import { api } from './axios';

export type PersonalRecord = Record<string, unknown> & { id: string; title?: string; name?: string; description?: string | null };

const path = (resource: string) => `/api/v1/${resource}`;

export const listPersonal = async <T extends PersonalRecord>(resource: string): Promise<T[]> => {
  const { data } = await api.get<T[]>(path(resource));
  return data;
};

export const createPersonal = async <T extends PersonalRecord>(resource: string, values: Partial<T>): Promise<T> => {
  const { data } = await api.post<T>(path(resource), values);
  return data;
};

export const updatePersonal = async <T extends PersonalRecord>(resource: string, id: string, values: Partial<T>): Promise<T> => {
  const { data } = await api.patch<T>(`${path(resource)}/${id}`, values);
  return data;
};

export const deletePersonal = async (resource: string, id: string): Promise<void> => {
  await api.delete(`${path(resource)}/${id}`);
};
