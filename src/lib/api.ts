import type { Role, User, Task, TaskStatus } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('accessToken');
}

function getStoredRefresh(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('refreshToken');
}

function setTokens(access: string, refresh: string) {
  localStorage.setItem('accessToken', access);
  localStorage.setItem('refreshToken', refresh);
}

function clearTokens() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}

export async function refreshAccessToken(): Promise<boolean> {
  const refresh = getStoredRefresh();
  if (!refresh) return false;
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: refresh }),
  });
  const data = await res.json();
  if (!data.success || !data.accessToken) {
    clearTokens();
    return false;
  }
  setTokens(data.accessToken, data.refreshToken);
  return true;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ data?: T; error?: string; status: number }> {
  const token = getStoredToken();
  const headers: HeadersInit = { ...options.headers, 'Content-Type': 'application/json' };
  if (token) (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;

  let res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (res.status === 401) {
    const ok = await refreshAccessToken();
    if (ok) {
      const newToken = getStoredToken();
      if (newToken) (headers as Record<string, string>)['Authorization'] = `Bearer ${newToken}`;
      res = await fetch(`${API_URL}${path}`, { ...options, headers });
    }
  }

  const text = await res.text();
  let data: T | { success?: boolean; message?: string };
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    return { error: 'Invalid response', status: res.status };
  }

  if (!res.ok) {
    const msg = (data as { message?: string }).message || res.statusText;
    return { error: msg, status: res.status };
  }
  return { data: data as T, status: res.status };
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<{ user: User; accessToken: string; refreshToken: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    signup: (email: string, password: string, name: string, role?: Role) =>
      request<{ user: User; accessToken: string; refreshToken: string }>('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ email, password, name, role: role || 'user' }),
      }),
    me: () => request<{ user: User }>('/auth/me'),
    forgotPassword: (email: string) =>
      request<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    resetPassword: (token: string, password: string) =>
      request<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      }),
  },
  tasks: {
    list: (params?: { page?: number; limit?: number; status?: string; sortBy?: string; sortOrder?: string }) => {
      const sp = new URLSearchParams();
      if (params?.page) sp.set('page', String(params.page));
      if (params?.limit) sp.set('limit', String(params.limit));
      if (params?.status) sp.set('status', params.status);
      if (params?.sortBy) sp.set('sortBy', params.sortBy);
      if (params?.sortOrder) sp.set('sortOrder', params.sortOrder || 'desc');
      return request<{ tasks: Task[]; pagination: { page: number; limit: number; total: number; pages: number } }>(`/tasks?${sp}`);
    },
    get: (id: string) => request<{ task: Task }>(`/tasks/${id}`),
    create: (body: Partial<Task>) =>
      request<{ task: Task }>('/tasks', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Partial<Task>) =>
      request<{ task: Task }>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    move: (id: string, status: TaskStatus, order?: number) =>
      request<{ task: Task }>(`/tasks/${id}/move`, { method: 'POST', body: JSON.stringify({ status, order }) }),
    delete: (id: string) => request<{ message: string }>(`/tasks/${id}`, { method: 'DELETE' }),
  },
  users: {
    list: (params?: { page?: number; limit?: number; search?: string; role?: string }) => {
      const sp = new URLSearchParams();
      if (params?.page) sp.set('page', String(params.page));
      if (params?.limit) sp.set('limit', String(params.limit));
      if (params?.search) sp.set('search', params.search);
      if (params?.role) sp.set('role', params.role);
      return request<{ users: User[]; pagination: { page: number; limit: number; total: number; pages: number } }>(`/users?${sp}`);
    },
    get: (id: string) => request<{ user: User }>(`/users/${id}`),
    create: (body: { email: string; password: string; name: string; role: Role }) =>
      request<{ user: User }>('/users', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Partial<User> & { password?: string }) =>
      request<{ user: User }>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (id: string) => request<{ message: string }>(`/users/${id}`, { method: 'DELETE' }),
  },
};

export { getStoredToken, setTokens, clearTokens };
