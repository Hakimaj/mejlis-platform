import { api, buildQuery } from '@/api/client';
import type { City, SubCity, Zone } from '@/types';

export const geographyApi = {
  zones: () => api.get<Zone[]>('/geography/zones'),
  cities: (zoneId?: string) => api.get<City[]>(`/geography/cities${buildQuery({ zoneId })}`),
  subCities: (cityId?: string) =>
    api.get<SubCity[]>(`/geography/subcities${buildQuery({ cityId })}`),
};
