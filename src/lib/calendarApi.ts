import { createPersonal, deletePersonal, listPersonal, updatePersonal } from './personalCrudApi';
import type { PersonalRecord } from './personalCrudApi';
export type CalendarEvent = PersonalRecord & { startsAt: string; endsAt: string };
export const getCalendarEventsApi = () => listPersonal<CalendarEvent>('calendar');
export const createCalendarEventApi = (data: Partial<CalendarEvent>) => createPersonal<CalendarEvent>('calendar', data);
export const updateCalendarEventApi = (id: string, data: Partial<CalendarEvent>) => updatePersonal<CalendarEvent>('calendar', id, data);
export const deleteCalendarEventApi = (id: string) => deletePersonal('calendar', id);
