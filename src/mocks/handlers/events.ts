import { http, HttpResponse } from 'msw';
import type { Event, EventRegistration } from '@/types';
import type { EventInput } from '@/types/api';
import { amharicIncludes } from '@/lib/amharic';
import { hasPermission } from '@/lib/permissions';
import { normalizePhone } from '@/lib/phone';
import { appendAudit, db } from '../db';
import {
  badRequest,
  forbidden,
  getAuthUser,
  maybeFail,
  notFound,
  simulateLatency,
  unauthorized,
} from '../request';

export const eventHandlers = [
  http.get('/api/events', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const q = (url.searchParams.get('q') ?? '').trim();
    const type = url.searchParams.get('type');
    const status = url.searchParams.get('status');
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 20), 5), 100);

    let items = [...db.events];
    if (q) {
      items = items.filter(
        (e) => amharicIncludes(e.titleAm, q) || amharicIncludes(e.titleEn, q),
      );
    }
    if (type) items = items.filter((e) => e.type === type);
    if (status) items = items.filter((e) => e.status === status);
    items.sort((a, b) => a.startDateTime.localeCompare(b.startDateTime));

    const total = items.length;
    const start = (page - 1) * pageSize;
    return HttpResponse.json({ items: items.slice(start, start + pageSize), total, page, pageSize });
  }),

  http.get('/api/events/registrations', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const url = new URL(request.url);
    const eventId = url.searchParams.get('eventId');
    const q = (url.searchParams.get('q') ?? '').trim();
    const canViewContact = hasPermission(user.role, 'person.view_contact');

    let items = db.eventRegistrations
      .filter((r) => !eventId || r.eventId === eventId)
      .map((r) => ({
        ...r,
        phone: canViewContact ? r.phone : '',
        eventTitleAm: db.events.find((e) => e.id === r.eventId)?.titleAm ?? '—',
      }));
    if (q) {
      items = items.filter(
        (r) => amharicIncludes(r.name, q) || r.phone.includes(q),
      );
    }
    return HttpResponse.json({ items, total: items.length });
  }),

  http.get('/api/events/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const event = db.events.find((e) => e.id === params.id);
    if (!event) return notFound();
    const canViewContact = hasPermission(user.role, 'person.view_contact');
    const registrations = db.eventRegistrations
      .filter((r) => r.eventId === event.id)
      .map((r) => (canViewContact ? r : { ...r, phone: '' }));
    return HttpResponse.json({ event, registrations });
  }),

  http.post('/api/events', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'event.create')) return forbidden();
    await simulateLatency();
    const body = (await request.json()) as EventInput;
    if (!body.titleAm?.trim()) return badRequest('MISSING_TITLE');

    const created: Event = {
      ...body,
      id: `evt-${Date.now()}`,
      titleAm: body.titleAm.trim(),
      timezone: body.timezone ?? 'Africa/Addis_Ababa',
      registeredCount: 0,
      status: body.status ?? 'published',
    };
    db.events.unshift(created);
    appendAudit({
      userId: user.id,
      action: 'event.create',
      entityType: 'event',
      entityId: created.id,
      after: { titleAm: created.titleAm },
    });
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch('/api/events/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'event.create')) return forbidden();
    await simulateLatency();
    const event = db.events.find((e) => e.id === params.id);
    if (!event) return notFound();
    const body = (await request.json()) as Partial<EventInput>;
    Object.assign(event, body);
    return HttpResponse.json(event);
  }),

  http.post('/api/events/:id/cancel', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'event.create')) return forbidden();
    await simulateLatency();
    const event = db.events.find((e) => e.id === params.id);
    if (!event) return notFound();
    const body = (await request.json()) as { reason?: string };
    event.status = 'cancelled';
    event.cancelReason = body.reason;
    return HttpResponse.json(event);
  }),

  http.post('/api/events/:id/register', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const event = db.events.find((e) => e.id === params.id);
    if (!event) return notFound();
    const body = (await request.json()) as { name: string; phone: string };
    const created: EventRegistration = {
      id: `reg-${Date.now()}`,
      eventId: event.id,
      name: body.name.trim(),
      phone: normalizePhone(body.phone) ?? body.phone.trim(),
      paymentStatus: event.isPaid ? 'paid' : 'free',
      registeredAt: new Date().toISOString(),
      checkedIn: false,
    };
    db.eventRegistrations.unshift(created);
    event.registeredCount += 1;
    return HttpResponse.json(created, { status: 201 });
  }),

  http.post('/api/registrations/:id/checkin', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const reg = db.eventRegistrations.find((r) => r.id === params.id);
    if (!reg) return notFound();
    const body = (await request.json()) as { checkedIn: boolean };
    reg.checkedIn = body.checkedIn;
    reg.checkedInAt = body.checkedIn ? new Date().toISOString() : undefined;
    return HttpResponse.json(reg);
  }),

  http.post('/api/events/:id/remind', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const event = db.events.find((e) => e.id === params.id);
    if (!event) return notFound();
    return HttpResponse.json({ sent: event.registeredCount });
  }),
];
