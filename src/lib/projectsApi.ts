import { createPersonal, deletePersonal, listPersonal, updatePersonal } from './personalCrudApi';
import type { PersonalRecord } from './personalCrudApi';
export type Project = PersonalRecord & { name: string; status: 'PLANNING' | 'ACTIVE' | 'COMPLETED' | 'ON_HOLD' };
export const getProjectsApi = () => listPersonal<Project>('projects');
export const createProjectApi = (data: Partial<Project>) => createPersonal<Project>('projects', data);
export const updateProjectApi = (id: string, data: Partial<Project>) => updatePersonal<Project>('projects', id, data);
export const deleteProjectApi = (id: string) => deletePersonal('projects', id);
