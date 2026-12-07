import { http, HttpResponse } from 'msw';
import type { Permission, Role } from '@/types';
import type { AuditLogItem, SystemSettings, UserAdminItem } from '@/types/api';
import { hasPermission } from '@/lib/permissions';
import { normalizePhone } from '@/lib/phone';
import { appendAudit, db } from '../db';
import { DEMO_PASSWORD, toPublicUser } from '../seed/users';
import {
  badRequest,
  forbidden,
  getAuthUser,
  notFound,
  simulateLatency,
  unauthorized,
} from '../request';

export const adminHandlers = [
  http.get('/api/admin/users', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'user.manage')) return forbidden();
    await simulateLatency();

    const items: UserAdminItem[] = db.users.map((u) => ({
      ...toPublicUser(u),
      twoFactorEnabled: db.settings.security.require2faRoles.includes(u.role),
      zoneNameAm: u.zoneId ? db.zones.find((z) => z.id === u.zoneId)?.nameAm : undefined,
      institutionNameAm: u.institutionId
        ? db.institutions.find((i) => i.id === u.institutionId)?.nameAm
        : undefined,
    }));
    return HttpResponse.json({ items, total: items.length });
  }),

  http.post('/api/admin/users/invite', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'user.manage')) return forbidden();
    await simulateLatency();

    const body = (await request.json()) as {
      name: string;
      email: string;
      phone: string;
      role: Role;
      zoneId?: string;
      institutionId?: string;
    };
    if (!body.name?.trim() || !body.email?.trim()) return badRequest('MISSING_FIELDS');

    const created = {
      id: `u-${Date.now()}`,
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      phone: normalizePhone(body.phone) ?? body.phone,
      role: body.role,
      zoneId: body.zoneId || undefined,
      institutionId: body.institutionId || undefined,
      isActive: true,
      password: DEMO_PASSWORD,
    };
    db.users.unshift(created);
    appendAudit({
      userId: user.id,
      action: 'user.invite',
      entityType: 'user',
      entityId: created.id,
      after: { role: created.role, email: created.email },
    });
    return HttpResponse.json(
      {
        user: toPublicUser(created),
        inviteLink: `${window.location.origin}/reset-password?token=inv-${created.id}`,
      },
      { status: 201 },
    );
  }),

  http.patch('/api/admin/users/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'user.manage')) return forbidden();
    await simulateLatency();
    const target = db.users.find((u) => u.id === params.id);
    if (!target) return notFound();
    const body = (await request.json()) as Partial<{
      name: string;
      role: Role;
      isActive: boolean;
      zoneId: string;
      institutionId: string;
    }>;
    const before = { role: target.role, isActive: target.isActive };
    Object.assign(target, body);
    appendAudit({
      userId: user.id,
      action: 'user.update',
      entityType: 'user',
      entityId: target.id,
      before,
      after: { role: target.role, isActive: target.isActive },
    });
    return HttpResponse.json(toPublicUser(target));
  }),

  http.post('/api/admin/users/:id/force-logout', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'user.manage')) return forbidden();
    await simulateLatency();
    appendAudit({
      userId: user.id,
      action: 'user.force_logout',
      entityType: 'user',
      entityId: String(params.id),
    });
    return HttpResponse.json({ ok: true });
  }),

  http.post('/api/access-requests', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const body = (await request.json()) as { requestedRole: Role; zoneId?: string };
    const req = {
      id: `rr-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      requestedRole: body.requestedRole,
      zoneId: body.zoneId ?? user.zoneId,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    };
    db.roleRequests.unshift(req);
    return HttpResponse.json(req, { status: 201 });
  }),

  http.get('/api/admin/roles', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'user.manage')) return forbidden();
    return HttpResponse.json(db.rolePermissions);
  }),

  http.patch('/api/admin/roles/:role', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (user.role !== 'SUPER_ADMIN') return forbidden();
    const role = params.role as Role;
    if (role === 'SUPER_ADMIN') return badRequest('SYSTEM_ROLE_LOCKED');
    const body = (await request.json()) as { permissions: Permission[] };
    const before = db.rolePermissions[role];
    db.rolePermissions[role] = body.permissions;
    appendAudit({
      userId: user.id,
      action: 'role.permissions_update',
      entityType: 'role',
      entityId: role,
      before: { count: before.length },
      after: { count: body.permissions.length },
    });
    return HttpResponse.json(db.rolePermissions);
  }),

  http.get('/api/admin/audit', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'audit.view')) return forbidden();
    await simulateLatency();

    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    const action = url.searchParams.get('action');
    const entityType = url.searchParams.get('entityType');
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');

    let items: AuditLogItem[] = db.auditLogs.map((log) => ({
      ...log,
      userName: db.users.find((u) => u.id === log.userId)?.name ?? log.userId,
    }));
    if (userId) items = items.filter((l) => l.userId === userId);
    if (action) items = items.filter((l) => l.action.toLowerCase().includes(action.toLowerCase()));
    if (entityType) items = items.filter((l) => l.entityType === entityType);
    if (dateFrom) items = items.filter((l) => l.createdAt.slice(0, 10) >= dateFrom);
    if (dateTo) items = items.filter((l) => l.createdAt.slice(0, 10) <= dateTo);

    return HttpResponse.json({ items, total: items.length });
  }),

  http.get('/api/admin/settings', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'settings.manage')) return forbidden();
    return HttpResponse.json(db.settings);
  }),

  http.patch('/api/admin/settings', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'settings.manage')) return forbidden();
    const body = (await request.json()) as Partial<SystemSettings>;
    db.settings = { ...db.settings, ...body };
    appendAudit({
      userId: user.id,
      action: 'settings.update',
      entityType: 'settings',
      entityId: 'global',
    });
    return HttpResponse.json(db.settings);
  }),

  http.patch('/api/me', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    const body = (await request.json()) as { name?: string; phone?: string };
    if (body.name?.trim()) user.name = body.name.trim();
    if (body.phone?.trim()) user.phone = normalizePhone(body.phone) ?? body.phone.trim();
    return HttpResponse.json(toPublicUser(user));
  }),
];
