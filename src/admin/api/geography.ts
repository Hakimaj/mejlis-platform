import { api, buildQuery } from '@/api/client';
import type { City, SubCity, SubCityAlias, Zone } from '@/types';

export const geographyApi = {
  zones: () => api.get<Zone[]>('/geography/zones'),
  cities: (zoneId?: string) => api.get<City[]>(`/geography/cities${buildQuery({ zoneId })}`),
  subCities: (cityId?: string) =>
    api.get<SubCity[]>(`/geography/subcities${buildQuery({ cityId })}`),
  aliases: () => api.get<SubCityAlias[]>('/geography/aliases'),

  createZone: (input: { nameAm: string; nameEn: string }) =>
    api.post<Zone>('/admin/lookups/zones', input),
  updateZone: (id: string, input: { nameAm?: string; nameEn?: string }) =>
    api.patch<Zone>(`/admin/lookups/zones/${id}`, input),
  deleteZone: (id: string) => api.delete<void>(`/admin/lookups/zones/${id}`),

  createCity: (input: { zoneId: string; nameAm: string; nameEn: string }) =>
    api.post<City>('/admin/lookups/cities', input),
  updateCity: (id: string, input: { zoneId?: string; nameAm?: string; nameEn?: string }) =>
    api.patch<City>(`/admin/lookups/cities/${id}`, input),
  deleteCity: (id: string) => api.delete<void>(`/admin/lookups/cities/${id}`),

  createSubCity: (input: { cityId: string; nameAm: string; nameEn: string }) =>
    api.post<SubCity>('/admin/lookups/subcities', input),
  updateSubCity: (id: string, input: { cityId?: string; nameAm?: string; nameEn?: string }) =>
    api.patch<SubCity>(`/admin/lookups/subcities/${id}`, input),
  deleteSubCity: (id: string) => api.delete<void>(`/admin/lookups/subcities/${id}`),

  createAlias: (input: { subCityId: string; alias: string }) =>
    api.post<SubCityAlias>('/admin/lookups/aliases', input),
  deleteAlias: (id: string) => api.delete<void>(`/admin/lookups/aliases/${id}`),
};
