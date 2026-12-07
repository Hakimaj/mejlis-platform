import { http, HttpResponse } from 'msw';
import type {
  PersonDetail,
  PersonInput,
  PersonListItem,
  PositionInput,
  PositionWithLabels,
} from '@/types/api';
import type { Person, Position, PositionBody } from '@/types';
import { amharicIncludes, similarityScore } from '@/lib/amharic';
import { hasPermission } from '@/lib/permissions';
import { normalizePhone } from '@/lib/phone';
import { appendAudit, db, personInScope } from '../db';
import {
  badRequest,
  forbidden,
  getAuthUser,
  maybeFail,
  notFound,
  simulateLatency,
  unauthorized,
} from '../request';

function enrichPosition(position: Position): PositionWithLabels {
  const zone = position.zoneId ? db.zones.find((z) => z.id === position.zoneId) : undefined;
  const inst = position.institutionId
    ? db.institutions.find((i) => i.id === position.institutionId)
    : undefined;
  return {
    ...position,
    zoneNameAm: zone?.nameAm,
    zoneNameEn: zone?.nameEn,
    institutionNameAm: inst?.nameAm,
    institutionNameEn: inst?.nameEn,
  };
}

function enrichPerson(person: Person, canViewContact: boolean): PersonListItem {
  const positions = db.positions
    .filter((pos) => pos.personId === person.id)
    .map(enrichPosition);
  return {
    ...(canViewContact ? person : { ...person, phone: undefined, email: undefined }),
    positions,
  };
}

export const peopleHandlers = [
  http.get('/api/people', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const q = (url.searchParams.get('q') ?? '').trim();
    const body = url.searchParams.get('body') as PositionBody | '' | null;
    const title = (url.searchParams.get('title') ?? '').trim();
    const zoneId =
      user.role === 'SUPER_ADMIN' ? url.searchParams.get('zoneId') : user.zoneId ?? null;
    const institutionId = url.searchParams.get('institutionId');
    const isActive = url.searchParams.get('isActive');
    const hasContact = url.searchParams.get('hasContact');
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 10), 5), 200);
    const canViewContact = hasPermission(user.role, 'person.view_contact');

    let people = db.people.filter((person) => personInScope(user, person.id));

    if (q) {
      const normalizedQueryPhone = normalizePhone(q);
      people = people.filter(
        (person) =>
          amharicIncludes(person.fullName, q) ||
          (normalizedQueryPhone && person.phone === normalizedQueryPhone) ||
          (person.phone && person.phone.includes(q)),
      );
    }

    let enriched = people.map((p) => enrichPerson(p, canViewContact));

    if (body) {
      enriched = enriched.filter((p) => p.positions.some((pos) => pos.body === body));
    }
    if (title) {
      enriched = enriched.filter((p) =>
        p.positions.some((pos) => amharicIncludes(pos.title, title)),
      );
    }
    if (zoneId) {
      enriched = enriched.filter((p) => p.positions.some((pos) => pos.zoneId === zoneId));
    }
    if (institutionId) {
      enriched = enriched.filter((p) =>
        p.positions.some((pos) => pos.institutionId === institutionId),
      );
    }
    if (isActive === 'true') {
      enriched = enriched.filter((p) => p.positions.some((pos) => pos.isActive));
    } else if (isActive === 'false') {
      enriched = enriched.filter(
        (p) => p.positions.length === 0 || p.positions.every((pos) => !pos.isActive),
      );
    }
    if (hasContact === 'true') {
      enriched = enriched.filter((p) => Boolean(p.phone || p.email));
    } else if (hasContact === 'false') {
      enriched = enriched.filter((p) => !p.phone && !p.email);
    }

    enriched.sort((a, b) => a.fullName.localeCompare(b.fullName, 'am'));
    const total = enriched.length;
    const start = (page - 1) * pageSize;
    return HttpResponse.json({
      items: enriched.slice(start, start + pageSize),
      total,
      page,
      pageSize,
    });
  }),

  http.get('/api/people/check-duplicate', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    const url = new URL(request.url);
    const fullName = (url.searchParams.get('fullName') ?? '').trim();
    const phone = normalizePhone(url.searchParams.get('phone') ?? '');
    const excludeId = url.searchParams.get('excludeId') ?? '';

    const matches = db.people
      .filter((p) => p.id !== excludeId)
      .filter((p) => {
        const phoneMatch = Boolean(phone && p.phone === phone);
        const nameMatch =
          fullName.length >= 2 &&
          (amharicIncludes(p.fullName, fullName) || similarityScore(p.fullName, fullName) >= 0.78);
        return phoneMatch || nameMatch;
      })
      .slice(0, 5)
      .map((p) => ({ id: p.id, fullName: p.fullName, isPublic: p.isPublic }));

    return HttpResponse.json(matches);
  }),

  http.get('/api/people/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const person = db.people.find((p) => p.id === params.id);
    if (!person) return notFound();
    if (!personInScope(user, person.id)) return forbidden();

    const canViewContact = hasPermission(user.role, 'person.view_contact');
    const detail: PersonDetail = {
      person: canViewContact ? person : { ...person, phone: undefined, email: undefined },
      positions: db.positions.filter((pos) => pos.personId === person.id).map(enrichPosition),
      auditLogs: db.auditLogs.filter((a) => a.entityType === 'person' && a.entityId === person.id),
    };
    return HttpResponse.json(detail);
  }),

  http.post('/api/people', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'person.create')) return forbidden();
    await simulateLatency();

    const body = (await request.json()) as PersonInput;
    if (!body.fullName?.trim()) return badRequest('MISSING_NAME');
    const normalizedPhone = body.phone ? normalizePhone(body.phone) ?? body.phone.trim() : undefined;

    const created: Person = {
      id: `p-${Date.now()}`,
      fullName: body.fullName.trim(),
      phone: normalizedPhone,
      email: body.email?.trim() || undefined,
      photoUrl: body.photoUrl,
      isPublic: Boolean(body.isPublic),
      notes: body.notes?.trim() || undefined,
    };
    db.people.unshift(created);
    appendAudit({
      userId: user.id,
      action: 'person.create',
      entityType: 'person',
      entityId: created.id,
      after: { fullName: created.fullName },
    });
    return HttpResponse.json(enrichPerson(created, true), { status: 201 });
  }),

  http.patch('/api/people/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'person.edit')) return forbidden();
    await simulateLatency();

    const person = db.people.find((p) => p.id === params.id);
    if (!person) return notFound();
    if (!personInScope(user, person.id)) return forbidden();

    const body = (await request.json()) as Partial<PersonInput>;
    const before = { fullName: person.fullName, isPublic: person.isPublic };
    if (body.fullName !== undefined) person.fullName = body.fullName.trim();
    if (body.phone !== undefined) {
      person.phone = body.phone ? normalizePhone(body.phone) ?? body.phone.trim() : undefined;
    }
    if (body.email !== undefined) person.email = body.email.trim() || undefined;
    if (body.photoUrl !== undefined) person.photoUrl = body.photoUrl;
    if (body.isPublic !== undefined) person.isPublic = body.isPublic;
    if (body.notes !== undefined) person.notes = body.notes.trim() || undefined;

    appendAudit({
      userId: user.id,
      action: 'person.update',
      entityType: 'person',
      entityId: person.id,
      before,
      after: { fullName: person.fullName, isPublic: person.isPublic },
    });
    return HttpResponse.json(enrichPerson(person, hasPermission(user.role, 'person.view_contact')));
  }),

  http.delete('/api/people/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'person.edit')) return forbidden();
    await simulateLatency();
    const idx = db.people.findIndex((p) => p.id === params.id);
    if (idx === -1) return notFound();
    if (!personInScope(user, db.people[idx].id)) return forbidden();
    const [removed] = db.people.splice(idx, 1);
    for (let i = db.positions.length - 1; i >= 0; i -= 1) {
      if (db.positions[i].personId === removed.id) db.positions.splice(i, 1);
    }
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/people/:id/positions', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'person.edit')) return forbidden();
    await simulateLatency();
    const person = db.people.find((p) => p.id === params.id);
    if (!person) return notFound();
    const body = (await request.json()) as PositionInput;
    if (!body.title?.trim()) return badRequest('MISSING_TITLE');

    const created: Position = {
      id: `pos-${Date.now()}`,
      personId: person.id,
      body: body.body,
      title: body.title.trim(),
      zoneId: body.zoneId || undefined,
      institutionId: body.institutionId || undefined,
      termStart: body.termStart || undefined,
      termEnd: body.termEnd || undefined,
      isActive: body.isActive,
    };
    db.positions.unshift(created);
    return HttpResponse.json(enrichPosition(created), { status: 201 });
  }),

  http.patch('/api/positions/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'person.edit')) return forbidden();
    await simulateLatency();
    const pos = db.positions.find((p) => p.id === params.id);
    if (!pos) return notFound();
    const body = (await request.json()) as Partial<PositionInput>;
    Object.assign(pos, body);
    return HttpResponse.json(enrichPosition(pos));
  }),

  http.delete('/api/positions/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'person.edit')) return forbidden();
    await simulateLatency();
    const idx = db.positions.findIndex((p) => p.id === params.id);
    if (idx === -1) return notFound();
    db.positions.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
