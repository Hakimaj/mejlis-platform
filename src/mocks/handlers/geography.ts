import { http, HttpResponse } from 'msw';
import { db } from '../db';
import { getAuthUser, simulateLatency, unauthorized } from '../request';

export const geographyHandlers = [
  http.get('/api/geography/zones', async ({ request }) => {
    if (!getAuthUser(request)) return unauthorized();
    await simulateLatency();
    return HttpResponse.json(db.zones);
  }),

  http.get('/api/geography/cities', async ({ request }) => {
    if (!getAuthUser(request)) return unauthorized();
    await simulateLatency();
    const zoneId = new URL(request.url).searchParams.get('zoneId');
    return HttpResponse.json(zoneId ? db.cities.filter((city) => city.zoneId === zoneId) : db.cities);
  }),

  http.get('/api/geography/subcities', async ({ request }) => {
    if (!getAuthUser(request)) return unauthorized();
    await simulateLatency();
    const cityId = new URL(request.url).searchParams.get('cityId');
    return HttpResponse.json(
      cityId ? db.subCities.filter((subCity) => subCity.cityId === cityId) : db.subCities,
    );
  }),
];
