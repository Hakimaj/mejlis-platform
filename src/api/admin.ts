import { api, buildQuery } from '@/api/client';
import type { Permission, Role, User } from '@/types';
import type { AuditLogItem, SystemSettings, UserAdminItem } from '@/types/api';

export const adminApi = {
  users: () => api.get<{ items: UserAdminItem[]; total: number }>('/admin/users'),
  inviteUser: (input: {
    name: string;
    email: string;
    phone: string;
    role: Role;
    zoneId?: string;
    institutionId?: string;
  }) => api.post<{ user: User; inviteLink: string }>('/admin/users/invite', input),
  updateUser: (
    id: string,
    input: Partial<{ name: string; role: Role; isActive: boolean; zoneId: string; institutionId: string }>,
  ) => api.patch<User>(`/admin/users/${id}`, input),
  forceLogout: (id: string) => api.post<{ ok: boolean }>(`/admin/users/${id}/force-logout`),
  requestAccess: (input: { requestedRole: Role; zoneId?: string }) =>
    api.post('/access-requests', input),
  roles: () => api.get<Record<Role, Permission[]>>('/admin/roles'),
  updateRolePermissions: (role: Role, permissions: Permission[]) =>
    api.patch<Record<Role, Permission[]>>(`/admin/roles/${role}`, { permissions }),
  auditLogs: (params: {
    userId?: string;
    action?: string;
    entityType?: string;
    dateFrom?: string;
    dateTo?: string;
  } = {}) => api.get<{ items: AuditLogItem[]; total: number }>(`/admin/audit${buildQuery(params)}`),
  settings: () => api.get<SystemSettings>('/admin/settings'),
  updateSettings: (input: Partial<SystemSettings>) =>
    api.patch<SystemSettings>('/admin/settings', input),
  updateProfile: (input: { name?: string; phone?: string }) => api.patch<User>('/me', input),
};
