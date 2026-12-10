import { http, HttpResponse } from 'msw';
import type {
  DuplicateMatch,
  ImportInstitutionRow,
  ImportSummary,
  InstitutionDetail,
  InstitutionInput,
  InstitutionListItem,
  BulkInstitutionInput,
} from '@/types/api';
import type { Institution, InstitutionType } from '@/types';
import { amharicIncludes, similarityScore } from '@/lib/amharic';
import { hasPermission } from '@/lib/permissions';
import {
  appendAudit,
  db,
  getSubCityLabel,
  isInstitutionInScope,
  scopedCampaigns,
  scopedInstitutions,
} from '../db';
import {
  badRequest,
  forbidden,
  getAuthUser,
  maybeFail,
  notFound,
  simulateLatency,
  unauthorized,
} from '../request';

const SORTABLE: Record<string, (institution: Institution) => string | number> = {
  nameAm: (institution) => institution.nameAm,
  areaSqm: (institution) => institution.areaSqm ?? 0,
  yearFounded: (institution) => institution.yearFounded ?? 0,
  status: (institution) => institution.status,
  landStatus: (institution) => institution.landStatus,
  updatedAt: (institution) => institution.updatedAt,
  createdAt: (institution) => institution.createdAt,
};

function enrichInstitution(institution: Institution): InstitutionListItem {
  const zone = db.zones.find((item) => item.id === institution.zoneId);
  const city = db.cities.find((item) => item.id === institution.cityId);
  const docs = db.documents.filter((doc) => doc.institutionId === institution.id);
  return {
    ...institution,
    zoneNameAm: zone?.nameAm ?? '—',
    cityNameAm: city?.nameAm ?? '—',
    subCityNameAm: getSubCityLabel(institution.subCityId),
    documentCount: docs.length,
    hasMapDoc: docs.some((doc) => doc.kind === 'deed_map'),
  };
}

export const institutionHandlers = [
  http.get('/api/institutions', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const type = (url.searchParams.get('type') as InstitutionType) || 'masjid';
    const q = (url.searchParams.get('q') ?? '').trim();
    const status = url.searchParams.get('status');
    const landStatus = url.searchParams.get('landStatus');
    const approvalStatus = url.searchParams.get('approvalStatus');
    const cityId = url.searchParams.get('cityId');
    const subCityId = url.searchParams.get('subCityId');
    const yearFrom = Number(url.searchParams.get('yearFrom') ?? 0) || undefined;
    const yearTo = Number(url.searchParams.get('yearTo') ?? 0) || undefined;
    const areaMin = Number(url.searchParams.get('areaMin') ?? 0) || undefined;
    const areaMax = Number(url.searchParams.get('areaMax') ?? 0) || undefined;
    const missingData = url.searchParams.get('missingData') === 'true';
    const hasMapDoc = url.searchParams.get('hasMapDoc') === 'true';
    const zoneParam = user.role === 'SUPER_ADMIN' ? url.searchParams.get('zoneId') : null;
    const sortBy = url.searchParams.get('sortBy') ?? 'nameAm';
    const sortDir = url.searchParams.get('sortDir') === 'desc' ? 'desc' : 'asc';
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 10), 5), 250);

    let items = scopedInstitutions(user, zoneParam).filter(
      (institution) => institution.type === type,
    );

    if (q) {
      items = items.filter(
        (institution) =>
          amharicIncludes(institution.nameAm, q) ||
          amharicIncludes(institution.nameEn, q) ||
          amharicIncludes(institution.kebele, q),
      );
    }
    if (status) items = items.filter((institution) => institution.status === status);
    if (landStatus) items = items.filter((institution) => institution.landStatus === landStatus);
    if (approvalStatus) {
      items = items.filter((institution) => institution.approvalStatus === approvalStatus);
    }
    if (cityId) items = items.filter((institution) => institution.cityId === cityId);
    if (subCityId) items = items.filter((institution) => institution.subCityId === subCityId);
    if (yearFrom) {
      items = items.filter((i) => typeof i.yearFounded === 'number' && i.yearFounded >= yearFrom);
    }
    if (yearTo) {
      items = items.filter((i) => typeof i.yearFounded === 'number' && i.yearFounded <= yearTo);
    }
    if (areaMin) {
      items = items.filter((i) => typeof i.areaSqm === 'number' && i.areaSqm >= areaMin);
    }
    if (areaMax) {
      items = items.filter((i) => typeof i.areaSqm === 'number' && i.areaSqm <= areaMax);
    }
    if (missingData) {
      items = items.filter((i) => {
        const docs = db.documents.filter((d) => d.institutionId === i.id);
        return !i.areaSqm || !i.yearFounded || typeof i.lat !== 'number' || docs.length === 0;
      });
    }
    if (hasMapDoc) {
      items = items.filter((i) =>
        db.documents.some((d) => d.institutionId === i.id && d.kind === 'deed_map'),
      );
    }

    const sorter = SORTABLE[sortBy] ?? SORTABLE.nameAm;
    items = [...items].sort((a, b) => {
      const first = sorter(a);
      const second = sorter(b);
      const comparison =
        typeof first === 'number' && typeof second === 'number'
          ? first - second
          : String(first).localeCompare(String(second), 'am');
      return sortDir === 'desc' ? -comparison : comparison;
    });

    const total = items.length;
    const start = (page - 1) * pageSize;
    const paged: InstitutionListItem[] = items.slice(start, start + pageSize).map(enrichInstitution);
    return HttpResponse.json({ items: paged, total, page, pageSize });
  }),

  http.get('/api/institutions/check-duplicate', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    const url = new URL(request.url);
    const name = (url.searchParams.get('name') ?? '').trim();
    const subCityId = url.searchParams.get('subCityId') ?? '';
    const excludeId = url.searchParams.get('excludeId') ?? '';
    if (name.length < 2) return HttpResponse.json([]);

    const matches: DuplicateMatch[] = db.institutions
      .filter((inst) => inst.id !== excludeId)
      .filter((inst) => (!subCityId || inst.subCityId === subCityId))
      .filter(
        (inst) =>
          amharicIncludes(inst.nameAm, name) ||
          similarityScore(inst.nameAm, name) >= 0.72 ||
          (inst.nameEn ? similarityScore(inst.nameEn, name) >= 0.75 : false),
      )
      .slice(0, 5)
      .map((inst) => ({
        id: inst.id,
        nameAm: inst.nameAm,
        nameEn: inst.nameEn,
        subCityNameAm: getSubCityLabel(inst.subCityId),
        type: inst.type,
      }));
    return HttpResponse.json(matches);
  }),

  http.get('/api/institutions/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const institution = db.institutions.find((item) => item.id === params.id);
    if (!institution) return notFound();
    if (!isInstitutionInScope(user, institution.id)) return forbidden();

    const zone = db.zones.find((z) => z.id === institution.zoneId);
    const city = db.cities.find((c) => c.id === institution.cityId);
    const subCity = db.subCities.find((sc) => sc.id === institution.subCityId);
    const parent = institution.parentInstitutionId
      ? db.institutions.find((i) => i.id === institution.parentInstitutionId)
      : undefined;
    const documents = db.documents.filter((d) => d.institutionId === institution.id);
    const posList = db.positions.filter((p) => p.institutionId === institution.id);
    const canViewContact = hasPermission(user.role, 'person.view_contact');
    const people = posList
      .map((position) => {
        const person = db.people.find((p) => p.id === position.personId);
        if (!person) return null;
        return {
          position,
          person: canViewContact ? person : { ...person, phone: undefined, email: undefined },
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const linkedInstitutions = db.institutions
      .filter((i) => i.parentInstitutionId === institution.id)
      .map(enrichInstitution);
    const linkedCampaigns = scopedCampaigns(user).filter(
      (c) => c.institutionId === institution.id,
    );
    const auditLogs = db.auditLogs.filter(
      (a) => a.entityType === 'institution' && a.entityId === institution.id,
    );

    const detail: InstitutionDetail = {
      institution,
      zoneNameAm: zone?.nameAm ?? '—',
      zoneNameEn: zone?.nameEn ?? '—',
      cityNameAm: city?.nameAm ?? '—',
      cityNameEn: city?.nameEn ?? '—',
      subCityNameAm: subCity?.nameAm,
      subCityNameEn: subCity?.nameEn,
      parentInstitution: parent
        ? { id: parent.id, type: parent.type, nameAm: parent.nameAm, nameEn: parent.nameEn }
        : undefined,
      documents,
      people,
      linkedInstitutions,
      linkedCampaigns,
      auditLogs,
    };
    return HttpResponse.json(detail);
  }),

  http.post('/api/institutions', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'institution.create')) return forbidden();
    await simulateLatency();

    const body = (await request.json()) as InstitutionInput;
    if (!body.nameAm?.trim() || !body.zoneId || !body.cityId) return badRequest('MISSING_FIELDS');
    if (user.role === 'ZONE_ADMIN' && body.zoneId !== user.zoneId) return forbidden();

    const now = new Date().toISOString();
    const { leadership, ...rest } = body;
    const created: Institution = {
      ...rest,
      id: `inst-${Date.now()}`,
      nameAm: body.nameAm.trim(),
      approvalStatus: body.approvalStatus ?? 'draft',
      createdAt: now,
      updatedAt: now,
      createdBy: user.id,
    };
    db.institutions.unshift(created);

    leadership?.forEach((entry, idx) => {
      db.positions.push({
        id: `pos-${Date.now()}-${idx}`,
        personId: entry.personId,
        body: 'masjid_committee',
        title: entry.title,
        zoneId: created.zoneId,
        institutionId: created.id,
        termStart: now.slice(0, 10),
        isActive: true,
      });
    });

    appendAudit({
      userId: user.id,
      action: 'institution.create',
      entityType: 'institution',
      entityId: created.id,
      after: { nameAm: created.nameAm, status: created.status, approvalStatus: created.approvalStatus },
    });

    return HttpResponse.json(enrichInstitution(created), { status: 201 });
  }),

  http.patch('/api/institutions/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'institution.edit')) return forbidden();
    await simulateLatency();

    const existing = db.institutions.find((i) => i.id === params.id);
    if (!existing) return notFound();
    if (!isInstitutionInScope(user, existing.id)) return forbidden();

    const body = (await request.json()) as Partial<InstitutionInput>;
    const before = {
      nameAm: existing.nameAm,
      status: existing.status,
      landStatus: existing.landStatus,
      areaSqm: existing.areaSqm,
      approvalStatus: existing.approvalStatus,
    };
    const { leadership, ...updates } = body;
    Object.assign(existing, updates, { updatedAt: new Date().toISOString() });

    if (leadership) {
      for (let i = db.positions.length - 1; i >= 0; i -= 1) {
        if (db.positions[i].institutionId === existing.id) db.positions.splice(i, 1);
      }
      leadership.forEach((entry, idx) => {
        db.positions.push({
          id: `pos-${Date.now()}-${idx}`,
          personId: entry.personId,
          body: 'masjid_committee',
          title: entry.title,
          zoneId: existing.zoneId,
          institutionId: existing.id,
          termStart: new Date().toISOString().slice(0, 10),
          isActive: true,
        });
      });
    }

    appendAudit({
      userId: user.id,
      action: 'institution.update',
      entityType: 'institution',
      entityId: existing.id,
      before,
      after: {
        nameAm: existing.nameAm,
        status: existing.status,
        landStatus: existing.landStatus,
        areaSqm: existing.areaSqm,
        approvalStatus: existing.approvalStatus,
      },
    });

    return HttpResponse.json(enrichInstitution(existing));
  }),

  http.delete('/api/institutions/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'institution.edit')) return forbidden();
    await simulateLatency();
    const idx = db.institutions.findIndex((i) => i.id === params.id);
    if (idx === -1) return notFound();
    if (!isInstitutionInScope(user, db.institutions[idx].id)) return forbidden();
    const [removed] = db.institutions.splice(idx, 1);
    appendAudit({
      userId: user.id,
      action: 'institution.delete',
      entityType: 'institution',
      entityId: removed.id,
      before: { nameAm: removed.nameAm },
    });
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/institutions/bulk', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'institution.edit')) return forbidden();
    await simulateLatency();
    const body = (await request.json()) as BulkInstitutionInput;
    let affected = 0;

    body.ids.forEach((id) => {
      if (!isInstitutionInScope(user, id)) return;
      const idx = db.institutions.findIndex((i) => i.id === id);
      if (idx === -1) return;
      if (body.action === 'delete') {
        db.institutions.splice(idx, 1);
        affected += 1;
      } else if (body.action === 'submit_approval') {
        db.institutions[idx].approvalStatus = 'pending';
        db.institutions[idx].updatedAt = new Date().toISOString();
        affected += 1;
      } else if (body.action === 'change_status' && body.status) {
        db.institutions[idx].status = body.status;
        db.institutions[idx].updatedAt = new Date().toISOString();
        affected += 1;
      } else if (body.action === 'make_public') {
        db.institutions[idx].publicVisible = true;
        db.institutions[idx].updatedAt = new Date().toISOString();
        affected += 1;
      } else if (body.action === 'hide_public') {
        db.institutions[idx].publicVisible = false;
        db.institutions[idx].updatedAt = new Date().toISOString();
        affected += 1;
      }
    });
    return HttpResponse.json({ affected });
  }),

  http.post('/api/institutions/import', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'institution.create')) return forbidden();
    await simulateLatency();

    const body = (await request.json()) as {
      type: InstitutionType;
      rows: ImportInstitutionRow[];
    };
    const summary: ImportSummary = { created: 0, updated: 0, skipped: 0, errors: [] };
    const now = new Date().toISOString();

    for (const row of body.rows) {
      const nameAm = row.data.nameAm?.trim();
      if (!nameAm) {
        summary.errors.push({ rowIndex: row.rowIndex, message: 'MISSING_NAME' });
        continue;
      }
      const zoneId =
        user.role === 'ZONE_ADMIN' && user.zoneId
          ? user.zoneId
          : row.data.zoneId || 'z-bahirdar';
      const cityId =
        row.data.cityId ||
        db.cities.find((c) => c.zoneId === zoneId)?.id ||
        'c-bahirdar';

      if (row.mode === 'update' && row.existingId) {
        const existing = db.institutions.find((i) => i.id === row.existingId);
        if (existing && isInstitutionInScope(user, existing.id)) {
          Object.assign(existing, row.data, { zoneId, cityId, updatedAt: now });
          summary.updated += 1;
          continue;
        }
      }

      db.institutions.unshift({
        id: `inst-imp-${Date.now()}-${row.rowIndex}`,
        type: body.type,
        nameAm,
        nameEn: row.data.nameEn,
        zoneId,
        cityId,
        subCityId: row.data.subCityId,
        kebele: row.data.kebele,
        areaSqm: row.data.areaSqm,
        yearFounded: row.data.yearFounded,
        landStatus: row.data.landStatus ?? 'other',
        status: row.data.status ?? 'active',
        notes: row.data.notes,
        approvalStatus: 'pending',
        createdAt: now,
        updatedAt: now,
        createdBy: user.id,
      });
      summary.created += 1;
    }

    appendAudit({
      userId: user.id,
      action: 'institution.import',
      entityType: 'institution',
      entityId: body.type,
      after: { created: summary.created, updated: summary.updated, errors: summary.errors.length },
    });

    return HttpResponse.json(summary);
  }),
];
