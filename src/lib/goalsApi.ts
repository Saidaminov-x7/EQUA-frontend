import { createPersonal, deletePersonal, listPersonal, updatePersonal } from './personalCrudApi';
import type { PersonalRecord } from './personalCrudApi';
export type Goal = PersonalRecord & { status: 'ACTIVE' | 'COMPLETED' | 'PAUSED'; progress: number; targetDate?: string | null };
export const getGoalsApi = () => listPersonal<Goal>('goals');
export const createGoalApi = (data: Partial<Goal>) => createPersonal<Goal>('goals', data);
export const updateGoalApi = (id: string, data: Partial<Goal>) => updatePersonal<Goal>('goals', id, data);
export const deleteGoalApi = (id: string) => deletePersonal('goals', id);
