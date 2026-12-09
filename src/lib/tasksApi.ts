import { createPersonal, deletePersonal, listPersonal, updatePersonal } from './personalCrudApi';
import type { PersonalRecord } from './personalCrudApi';
export type Task = PersonalRecord & { status: 'TODO' | 'IN_PROGRESS' | 'DONE'; priority: 'LOW' | 'MEDIUM' | 'HIGH'; dueDate?: string | null };
export const getTasksApi = () => listPersonal<Task>('tasks');
export const createTaskApi = (data: Partial<Task>) => createPersonal<Task>('tasks', data);
export const updateTaskApi = (id: string, data: Partial<Task>) => updatePersonal<Task>('tasks', id, data);
export const deleteTaskApi = (id: string) => deletePersonal('tasks', id);
