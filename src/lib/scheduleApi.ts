import { api } from './axios';

export type ScheduleBlock = {
  id: string;
  title: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  category?: string | null;
  color?: string | null;
};

export type ScheduleBlockDraft = Omit<ScheduleBlock, 'id'>;

export const getScheduleBlocksApi = async () => (await api.get<ScheduleBlock[]>('/api/v1/schedule')).data;
export const createScheduleBlockApi = async (value: ScheduleBlockDraft) => (await api.post<ScheduleBlock>('/api/v1/schedule', value)).data;
export const updateScheduleBlockApi = async (id: string, value: ScheduleBlockDraft) => (await api.patch<ScheduleBlock>(`/api/v1/schedule/${id}`, value)).data;
export const deleteScheduleBlockApi = async (id: string) => { await api.delete(`/api/v1/schedule/${id}`); };
