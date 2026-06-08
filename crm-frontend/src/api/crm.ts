import { api } from './client';
import type {
  AccessToken,
  Company,
  Paginated,
  Project,
  ProjectMember,
  Task,
  TaskListResponse,
  User,
} from '../types';

export const crm = {
  auth: {
    register: (body: { name: string; email: string; password: string }) =>
      api<AccessToken>('/auth/register', { method: 'POST', json: body }),
    login: (body: { email: string; password: string }) =>
      api<AccessToken>('/auth/login', { method: 'POST', json: body }),
  },
  user: {
    profile: () => api<User>('/user/profile'),
    updateProfile: (body: { name?: string; email?: string }) =>
      api<User>('/user/profile', { method: 'PATCH', json: body }),
  },
  company: {
    create: (body: { name: string }) =>
      api<Company>('/company', { method: 'POST', json: body }),
    list: (page = 1, limit = 20) =>
      api<Paginated<Company>>(`/company/list?page=${page}&limit=${limit}`),
    get: (id: string) => api<Company>(`/company/${id}`),
    membersList: (id: string, page = 1, limit = 20) =>
      api<Paginated<User>>(
        `/company/${id}/members-list?page=${page}&limit=${limit}`,
      ),
    connect: (body: { invite_code: string }) =>
      api<Company>('/company/connect', { method: 'POST', json: body }),
    disconnect: (id: string) =>
      api<void>(`/company/${id}/disconnect`, { method: 'DELETE' }),
  },
  project: {
    create: (companyId: string, body: { name: string; description?: string }) =>
      api<Project>(`/project/${companyId}`, { method: 'POST', json: body }),
    list: (companyId: string, page = 1, limit = 20) =>
      api<Paginated<Project>>(
        `/project/${companyId}/list?page=${page}&limit=${limit}`,
      ),
    get: (companyId: string, projectId: string) =>
      api<Project>(`/project/${companyId}/${projectId}`),
    members: (companyId: string, projectId: string) =>
      api<ProjectMember[]>(`/project/${companyId}/${projectId}/members`),
    addMember: (
      companyId: string,
      projectId: string,
      body: { userId: string; role: 'manager' | 'developer' | 'qa' },
    ) =>
      api<ProjectMember & { roleType: string }>(
        `/project/${companyId}/${projectId}/members`,
        { method: 'POST', json: body },
      ),
    removeMember: (companyId: string, projectId: string, userId: string) =>
      api<void>(
        `/project/${companyId}/${projectId}/members/${userId}`,
        { method: 'DELETE' },
      ),
  },
  task: {
    statuses: (companyId: string, projectId: string) =>
      api<{ data: string[] }>(
        `/project/${companyId}/${projectId}/task-statuses`,
      ),
    list: (companyId: string, projectId: string, status?: string) => {
      const q = status ? `?status=${encodeURIComponent(status)}` : '';
      return api<TaskListResponse>(
        `/project/${companyId}/${projectId}/tasks${q}`,
      );
    },
    get: (companyId: string, projectId: string, taskId: string) =>
      api<Task>(`/project/${companyId}/${projectId}/tasks/${taskId}`),
    create: (
      companyId: string,
      projectId: string,
      body: {
        title: string;
        description?: string;
        status?: string;
        priority?: string;
        dueDate?: string;
        estimatedTime?: number;
        assignedTo?: string;
      },
    ) =>
      api<Task>(`/project/${companyId}/${projectId}/tasks`, {
        method: 'POST',
        json: body,
      }),
    update: (
      companyId: string,
      projectId: string,
      taskId: string,
      body: Record<string, unknown>,
    ) =>
      api<Task>(`/project/${companyId}/${projectId}/tasks/${taskId}`, {
        method: 'PATCH',
        json: body,
      }),
    delete: (companyId: string, projectId: string, taskId: string) =>
      api<void>(`/project/${companyId}/${projectId}/tasks/${taskId}`, {
        method: 'DELETE',
      }),
  },
  role: {
    list: () => api<{ data: string[] }>('/role/list'),
  },
};
