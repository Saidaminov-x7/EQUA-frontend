// src/lib/authApi.ts
// API функции для авторизации

import { api } from './axios';
import type { AdminUser } from '../store/authStore';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AdminUser;
}

export interface AuthSession {
  id: string;
  userId?: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  current: boolean;
  user?: Pick<AdminUser, 'id' | 'name' | 'email' | 'role' | 'adminRole'>;
}

export interface AdminDeviceSession extends AuthSession {
  userId: string;
  user: Pick<AdminUser, 'id' | 'name' | 'email' | 'role' | 'adminRole'>;
}

// Вход в систему
export const loginApi = async (credentials: LoginCredentials): Promise<LoginResponse> => {
  const { data } = await api.post<LoginResponse>('/auth/login', credentials);
  return data;
};

// Выход
export const logoutApi = async (): Promise<void> => {
  await api.post('/auth/logout');
};

// Получить текущего пользователя (для инициализации сессии)
export const getMeApi = async (): Promise<AdminUser> => {
  const { data } = await api.get<AdminUser>('/auth/me');
  return data;
};

export const getAuthSessionsApi = async (): Promise<AuthSession[]> => {
  const { data } = await api.get<AuthSession[]>('/auth/sessions');
  return data;
};

export const getAdminDeviceSessionsApi = async (): Promise<AdminDeviceSession[]> => {
  const { data } = await api.get<AdminDeviceSession[]>('/admin/device-sessions');
  return data;
};

export const revokeAuthSessionApi = async (sessionId: string): Promise<{ success: boolean; current: boolean }> => {
  const { data } = await api.delete<{ success: boolean; current: boolean }>(`/auth/sessions/${encodeURIComponent(sessionId)}`);
  return data;
};

export const revokeAdminDeviceSessionApi = async (sessionId: string): Promise<{ success: boolean; current: boolean }> => {
  const { data } = await api.delete<{ success: boolean; current: boolean }>(`/admin/device-sessions/${encodeURIComponent(sessionId)}`);
  return data;
};

// Обновить access token через refresh (refresh token в cookie)
export const refreshApi = async (): Promise<{ accessToken: string }> => {
  const { data } = await api.post<{ accessToken: string }>('/auth/refresh');
  return data;
};
