import { api } from './axios';
import { createPersonal, deletePersonal, listPersonal, updatePersonal } from './personalCrudApi';
import type { PersonalRecord } from './personalCrudApi';
export type Habit = PersonalRecord & { cadence: 'DAILY' | 'WEEKLY' | 'CUSTOM'; status: 'ACTIVE' | 'ARCHIVED' };
export const getHabitsApi = () => listPersonal<Habit>('habits');
export const createHabitApi = (data: Partial<Habit>) => createPersonal<Habit>('habits', data);
export const updateHabitApi = (id: string, data: Partial<Habit>) => updatePersonal<Habit>('habits', id, data);
export const deleteHabitApi = (id: string) => deletePersonal('habits', id);
export const checkInHabitApi = async (id: string, date = new Date().toISOString().slice(0, 10)) => (await api.post(`/api/v1/habits/${id}/check-ins`, { date })).data;
