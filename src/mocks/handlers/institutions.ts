import { http, HttpResponse } from 'msw';
import type { InstitutionListItem } from '@/types/api';
import { db, getSubCityLabel, scopedInstitutions } from '../db';
import type { Institution } from '@/types';
import {
  getAuthUser,
  maybeFail,
  simulateLatency,
  unauthorized,
} from '../request';

const SORTABLE: Record<string, (institution: Institution) => string | number> = {
  nameAm: (institution) => institution.nameAm,
  areaSqm: (institution) => institution.areaSqm ?? 0,
  yearFounded: (institution) => institution.yearFounded ?? 0,
  status: (institution) => institution.status,
  landStatus: (institution) => institution.landStatus,
  createdAt: (institution) => institution.createdAt,
};

export const institutionHandlers = [
  http.get('/api/institutions', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const type = url.searchParams.get('type') ?? 'masjid';
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const status = url.searchParams.get('status');
    const landStatus = url.searchParams.get('landStatus');
    const subCityId = url.searchParams.get('subCityId');
    const zoneParam = user.role === 'SUPER_ADMIN' ? url.searchParams.get('zoneId') : null;
    const sortBy = url.searchParams.get('sortBy') ?? 'nameAm';
    const sortDir = url.searchParams.get('sortDir') === 'desc' ? 'desc' : 'asc';
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 10), 5), 100);

    let items = scopedInstitutions(user, zoneParam).filter(
      (institution) => institution.type === type,
    );
    if (q) {
      items = items.filter(
        (institution) =>
          institution.nameAm.toLowerCase().includes(q) ||
          institution.nameEn?.toLowerCase().includes(q) ||
          institution.kebele?.toLowerCase().includes(q),
      );
    }
    if (status) items = items.filter((institution) => institution.status === status);
    if (landStatus) items = items.filter((institution) => institution.landStatus === landStatus);
    if (subCityId) items = items.filter((institution) => institution.subCityId === subCityId);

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
    const paged: InstitutionListItem[] = items.slice(start, start + pageSize).map((institution) => {
      const zone = db.zones.find((item) => item.id === institution.zoneId);
      return {
        ...institution,
        zoneNameAm: zone?.nameAm ?? '—',
        subCityNameAm: getSubCityLabel(institution.subCityId),
      };
    });

    return HttpResponse.json({ items: paged, total, page, pageSize });
  }),
];
