import { http, HttpResponse } from 'msw';
import type { Announcement } from '@/types';
import type { AnnouncementAdminListParams, AnnouncementInput } from '@/types/api';
import { amharicIncludes } from '@/lib/amharic';
import { hasPermission } from '@/lib/permissions';
import { appendAudit, db } from '../db';
import { badRequest, forbidden, getAuthUser, notFound, unauthorized } from '../request';

function visibleInUserScope(
  user: NonNullable<ReturnType<typeof getAuthUser>>,
  announcement: Announcement,
) {
  if (user.role === 'SUPER_ADMIN') return true;
  if (user.role === 'ZONE_ADMIN') {
    return announcement.scopeLevel === 'region' || announcement.zoneId === user.zoneId;
  }
  if (user.role === 'MASJID_ADMIN') {
    return announcement.institutionId === user.institutionId;
  }
  return true;
}

function canManageScope(
  user: NonNullable<ReturnType<typeof getAuthUser>>,
  input: Pick<Announcement, 'scopeLevel' | 'zoneId' | 'institutionId'>,
) {
  if (user.role === 'SUPER_ADMIN') return true;
  if (user.role === 'ZONE_ADMIN') {
    if (input.scopeLevel === 'region') return false;
    if (input.scopeLevel === 'zone') return input.zoneId === user.zoneId;
    return db.institutions.some(
      (institution) =>
        institution.id === input.institutionId && institution.zoneId === user.zoneId,
    );
  }
  return (
    user.role === 'MASJID_ADMIN' &&
    input.scopeLevel === 'institution' &&
    input.institutionId === user.institutionId
  );
}

function uniqueSlug(slug: string | undefined, exceptId?: string) {
  const normalized = slug
    ?.trim()
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '');
  if (!normalized) return `announcement-${Date.now()}`;
  if (db.announcements.some((item) => item.slug === normalized && item.id !== exceptId)) {
    return `${normalized}-${Date.now().toString(36)}`;
  }
  return normalized;
}

function validateInput(input: Partial<AnnouncementInput>) {
  if (!input.titleAm?.trim() || !input.bodyAm?.trim()) return false;
  if (!input.publishAt || Number.isNaN(new Date(input.publishAt).getTime())) return false;
  if (!input.category || !['program', 'ramadan', 'eid', 'hajj', 'meeting', 'campaign', 'urgent', 'general'].includes(input.category)) return false;
  if (!input.scopeLevel || !['region', 'zone', 'institution'].includes(input.scopeLevel)) return false;
  if (input.scopeLevel === 'zone' && !input.zoneId) return false;
  if (input.scopeLevel === 'institution' && (!input.zoneId || !input.institutionId)) return false;
  return true;
}

export const announcementHandlers = [
  http.get('/api/announcements', ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'announcement.view')) return forbidden();
    const url = new URL(request.url);
    const params: AnnouncementAdminListParams = {
      q: url.searchParams.get('q') ?? '',
      status: (url.searchParams.get('status') ?? '') as AnnouncementAdminListParams['status'],
      category: (url.searchParams.get('category') ?? '') as AnnouncementAdminListParams['category'],
      scopeLevel: (url.searchParams.get('scopeLevel') ?? '') as AnnouncementAdminListParams['scopeLevel'],
      dateFrom: url.searchParams.get('dateFrom') ?? '',
      dateTo: url.searchParams.get('dateTo') ?? '',
      page: Math.max(Number(url.searchParams.get('page') ?? 1), 1),
      pageSize: Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 12), 1), 100),
    };
    let items = db.announcements.filter((item) => visibleInUserScope(user, item));
    if (params.q) {
      items = items.filter(
        (item) => amharicIncludes(item.titleAm, params.q!) || amharicIncludes(item.titleEn, params.q!),
      );
    }
    if (params.status) items = items.filter((item) => item.status === params.status);
    if (params.category) items = items.filter((item) => item.category === params.category);
    if (params.scopeLevel) items = items.filter((item) => item.scopeLevel === params.scopeLevel);
    if (params.dateFrom) items = items.filter((item) => item.publishAt >= params.dateFrom!);
    if (params.dateTo) items = items.filter((item) => item.publishAt <= params.dateTo!);
    items = [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const total = items.length;
    const start = ((params.page ?? 1) - 1) * (params.pageSize ?? 12);
    return HttpResponse.json({
      items: items.slice(start, start + (params.pageSize ?? 12)),
      total,
      page: params.page,
      pageSize: params.pageSize,
    });
  }),

  http.get('/api/announcements/:id', ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'announcement.view')) return forbidden();
    const announcement = db.announcements.find((item) => item.id === params.id);
    if (!announcement) return notFound();
    if (!visibleInUserScope(user, announcement)) return forbidden();
    return HttpResponse.json(announcement);
  }),

  http.post('/api/announcements', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'announcement.create')) return forbidden();
    const body = (await request.json()) as AnnouncementInput;
    if (!validateInput(body)) return badRequest('INVALID_ANNOUNCEMENT');
    if (!canManageScope(user, body)) return forbidden();
    const now = new Date().toISOString();
    const item: Announcement = {
      id: `ann-${Date.now()}`,
      slug: uniqueSlug(body.slug),
      titleAm: body.titleAm.trim(),
      titleEn: body.titleEn,
      bodyAm: body.bodyAm,
      bodyEn: body.bodyEn,
      category: body.category,
      scopeLevel: body.scopeLevel,
      zoneId: body.zoneId,
      institutionId: body.institutionId,
      coverImage: body.coverImage,
      attachments: body.attachments ?? [],
      publishAt: body.publishAt,
      expiresAt: body.expiresAt,
      pinned: body.pinned ?? false,
      urgent: body.urgent ?? false,
      linkedEventId: body.linkedEventId,
      linkedCampaignId: body.linkedCampaignId,
      status: 'draft',
      createdBy: user.id,
      createdAt: now,
      updatedAt: now,
    };
    db.announcements.unshift(item);
    appendAudit({
      userId: user.id,
      action: 'announcement.create',
      entityType: 'announcement',
      entityId: item.id,
      after: { titleAm: item.titleAm, status: item.status, scopeLevel: item.scopeLevel },
    });
    return HttpResponse.json(item, { status: 201 });
  }),

  http.patch('/api/announcements/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'announcement.create')) return forbidden();
    const item = db.announcements.find((announcement) => announcement.id === params.id);
    if (!item) return notFound();
    if (item.createdBy !== user.id && user.role === 'MASJID_ADMIN') return forbidden();
    if (!visibleInUserScope(user, item)) return forbidden();
    const body = (await request.json()) as Partial<AnnouncementInput>;
    if (body.status !== undefined) return badRequest('STATUS_TRANSITION_REQUIRED');
    if (body.scopeLevel || body.zoneId || body.institutionId) {
      const nextScope = {
        scopeLevel: body.scopeLevel ?? item.scopeLevel,
        zoneId: body.zoneId ?? item.zoneId,
        institutionId: body.institutionId ?? item.institutionId,
      };
      if (!canManageScope(user, nextScope)) return forbidden();
    }
    if (body.titleAm !== undefined && !body.titleAm.trim()) return badRequest('MISSING_TITLE');
    const before = { titleAm: item.titleAm, status: item.status };
    if (body.bodyAm !== undefined && !body.bodyAm.trim()) return badRequest('MISSING_BODY');
    if (body.publishAt !== undefined && Number.isNaN(new Date(body.publishAt).getTime())) {
      return badRequest('INVALID_PUBLISH_DATE');
    }
    const editableFields = new Set([
      'slug',
      'titleAm',
      'titleEn',
      'bodyAm',
      'bodyEn',
      'category',
      'scopeLevel',
      'zoneId',
      'institutionId',
      'coverImage',
      'attachments',
      'publishAt',
      'expiresAt',
      'pinned',
      'urgent',
      'linkedEventId',
      'linkedCampaignId',
    ]);
    const updates: Record<string, unknown> = Object.fromEntries(
      Object.entries(body).filter(([key, value]) => editableFields.has(key) && value !== undefined),
    );
    if (body.scopeLevel === 'region') {
      updates.zoneId = undefined;
      updates.institutionId = undefined;
    } else if (body.scopeLevel === 'zone') {
      updates.institutionId = undefined;
    }
    Object.assign(item, updates, {
      slug: body.slug ? uniqueSlug(body.slug, item.id) : item.slug,
      titleAm: body.titleAm?.trim() ?? item.titleAm,
      updatedAt: new Date().toISOString(),
    });
    appendAudit({
      userId: user.id,
      action: 'announcement.update',
      entityType: 'announcement',
      entityId: item.id,
      before,
      after: { titleAm: item.titleAm, status: item.status },
    });
    return HttpResponse.json(item);
  }),

  http.post('/api/announcements/:id/submit', ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'announcement.create')) return forbidden();
    const item = db.announcements.find((announcement) => announcement.id === params.id);
    if (!item) return notFound();
    if (!visibleInUserScope(user, item) || item.createdBy !== user.id) return forbidden();
    if (user.role !== 'MASJID_ADMIN') return badRequest('SUBMISSION_NOT_REQUIRED');
    item.status = 'pending_approval';
    item.updatedAt = new Date().toISOString();
    appendAudit({
      userId: user.id,
      action: 'announcement.submit',
      entityType: 'announcement',
      entityId: item.id,
      after: { status: item.status },
    });
    return HttpResponse.json(item);
  }),

  http.post('/api/announcements/:id/publish', ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'announcement.publish')) return forbidden();
    const item = db.announcements.find((announcement) => announcement.id === params.id);
    if (!item) return notFound();
    if (!canManageScope(user, item)) return forbidden();
    item.status = new Date(item.publishAt) > new Date() ? 'scheduled' : 'published';
    item.approvedBy = user.id;
    item.updatedAt = new Date().toISOString();
    appendAudit({
      userId: user.id,
      action: `announcement.${item.status}`,
      entityType: 'announcement',
      entityId: item.id,
      after: { status: item.status, publishAt: item.publishAt },
    });
    return HttpResponse.json(item);
  }),

  http.post('/api/announcements/:id/archive', ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'announcement.publish')) return forbidden();
    const item = db.announcements.find((announcement) => announcement.id === params.id);
    if (!item) return notFound();
    if (!canManageScope(user, item)) return forbidden();
    item.status = 'archived';
    item.updatedAt = new Date().toISOString();
    appendAudit({
      userId: user.id,
      action: 'announcement.archive',
      entityType: 'announcement',
      entityId: item.id,
      after: { status: item.status },
    });
    return HttpResponse.json(item);
  }),

  http.delete('/api/announcements/:id', ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    const index = db.announcements.findIndex((announcement) => announcement.id === params.id);
    if (index < 0) return notFound();
    const item = db.announcements[index];
    if (
      user.role !== 'SUPER_ADMIN' &&
      (!hasPermission(user.role, 'announcement.create') || item.createdBy !== user.id)
    ) {
      return forbidden();
    }
    if (item.status !== 'draft' && user.role !== 'SUPER_ADMIN') return forbidden();
    db.announcements.splice(index, 1);
    appendAudit({
      userId: user.id,
      action: 'announcement.delete',
      entityType: 'announcement',
      entityId: item.id,
      before: { titleAm: item.titleAm, status: item.status },
    });
    return new HttpResponse(null, { status: 204 });
  }),
];
