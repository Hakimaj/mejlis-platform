import { http, HttpResponse } from 'msw';
import { db } from '../db';
import { badRequest, forbidden, getAuthUser, notFound, simulateLatency, unauthorized } from '../request';

function requireSuperAdmin(request: Request) {
  const user = getAuthUser(request);
  if (!user) return { error: unauthorized() };
  if (user.role !== 'SUPER_ADMIN') return { error: forbidden() };
  return { user };
}

export const geographyHandlers = [
  http.get('/api/geography/zones', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    return HttpResponse.json(db.zones);
  }),

  http.get('/api/geography/cities', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const url = new URL(request.url);
    const zoneId = url.searchParams.get('zoneId');
    const items = zoneId ? db.cities.filter((city) => city.zoneId === zoneId) : db.cities;
    return HttpResponse.json(items);
  }),

  http.get('/api/geography/subcities', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const url = new URL(request.url);
    const cityId = url.searchParams.get('cityId');
    const items = cityId ? db.subCities.filter((subCity) => subCity.cityId === cityId) : db.subCities;
    return HttpResponse.json(items);
  }),

  http.get('/api/geography/aliases', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    return HttpResponse.json(db.subCityAliases);
  }),

  http.post('/api/admin/lookups/zones', async ({ request }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const body = (await request.json()) as { nameAm?: string; nameEn?: string };
    if (!body.nameAm?.trim() || !body.nameEn?.trim()) return badRequest('MISSING_FIELDS');
    const created = { id: `z-${Date.now()}`, nameAm: body.nameAm.trim(), nameEn: body.nameEn.trim() };
    db.zones.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch('/api/admin/lookups/zones/:id', async ({ request, params }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const item = db.zones.find((z) => z.id === params.id);
    if (!item) return notFound();
    const body = (await request.json()) as { nameAm?: string; nameEn?: string };
    if (body.nameAm !== undefined) item.nameAm = body.nameAm.trim();
    if (body.nameEn !== undefined) item.nameEn = body.nameEn.trim();
    return HttpResponse.json(item);
  }),

  http.delete('/api/admin/lookups/zones/:id', async ({ request, params }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const idx = db.zones.findIndex((z) => z.id === params.id);
    if (idx === -1) return notFound();
    db.zones.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/admin/lookups/cities', async ({ request }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const body = (await request.json()) as { zoneId?: string; nameAm?: string; nameEn?: string };
    if (!body.zoneId || !body.nameAm?.trim() || !body.nameEn?.trim()) return badRequest('MISSING_FIELDS');
    const created = {
      id: `c-${Date.now()}`,
      zoneId: body.zoneId,
      nameAm: body.nameAm.trim(),
      nameEn: body.nameEn.trim(),
    };
    db.cities.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch('/api/admin/lookups/cities/:id', async ({ request, params }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const item = db.cities.find((c) => c.id === params.id);
    if (!item) return notFound();
    const body = (await request.json()) as { zoneId?: string; nameAm?: string; nameEn?: string };
    if (body.zoneId !== undefined) item.zoneId = body.zoneId;
    if (body.nameAm !== undefined) item.nameAm = body.nameAm.trim();
    if (body.nameEn !== undefined) item.nameEn = body.nameEn.trim();
    return HttpResponse.json(item);
  }),

  http.delete('/api/admin/lookups/cities/:id', async ({ request, params }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const idx = db.cities.findIndex((c) => c.id === params.id);
    if (idx === -1) return notFound();
    db.cities.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/admin/lookups/subcities', async ({ request }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const body = (await request.json()) as { cityId?: string; nameAm?: string; nameEn?: string };
    if (!body.cityId || !body.nameAm?.trim() || !body.nameEn?.trim()) return badRequest('MISSING_FIELDS');
    const created = {
      id: `sc-${Date.now()}`,
      cityId: body.cityId,
      nameAm: body.nameAm.trim(),
      nameEn: body.nameEn.trim(),
    };
    db.subCities.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch('/api/admin/lookups/subcities/:id', async ({ request, params }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const item = db.subCities.find((sc) => sc.id === params.id);
    if (!item) return notFound();
    const body = (await request.json()) as { cityId?: string; nameAm?: string; nameEn?: string };
    if (body.cityId !== undefined) item.cityId = body.cityId;
    if (body.nameAm !== undefined) item.nameAm = body.nameAm.trim();
    if (body.nameEn !== undefined) item.nameEn = body.nameEn.trim();
    return HttpResponse.json(item);
  }),

  http.delete('/api/admin/lookups/subcities/:id', async ({ request, params }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const idx = db.subCities.findIndex((sc) => sc.id === params.id);
    if (idx === -1) return notFound();
    db.subCities.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/admin/lookups/aliases', async ({ request }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const body = (await request.json()) as { subCityId?: string; alias?: string };
    if (!body.subCityId || !body.alias?.trim()) return badRequest('MISSING_FIELDS');
    const created = {
      id: `sca-${Date.now()}`,
      subCityId: body.subCityId,
      alias: body.alias.trim(),
    };
    db.subCityAliases.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.delete('/api/admin/lookups/aliases/:id', async ({ request, params }) => {
    const auth = requireSuperAdmin(request);
    if (auth.error) return auth.error;
    await simulateLatency();
    const idx = db.subCityAliases.findIndex((a) => a.id === params.id);
    if (idx === -1) return notFound();
    db.subCityAliases.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
