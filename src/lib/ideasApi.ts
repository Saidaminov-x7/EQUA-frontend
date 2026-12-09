import { createPersonal, deletePersonal, listPersonal, updatePersonal } from './personalCrudApi';
import type { PersonalRecord } from './personalCrudApi';
export type Idea = PersonalRecord & { content: string };
export const getIdeasApi = () => listPersonal<Idea>('ideas');
export const createIdeaApi = (data: Partial<Idea>) => createPersonal<Idea>('ideas', data);
export const updateIdeaApi = (id: string, data: Partial<Idea>) => updatePersonal<Idea>('ideas', id, data);
export const deleteIdeaApi = (id: string) => deletePersonal('ideas', id);
