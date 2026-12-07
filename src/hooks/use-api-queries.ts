import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/api/dashboard';
import { geographyApi } from '@/api/geography';
import { institutionsApi } from '@/api/institutions';
import { notificationsApi, searchApi } from '@/api/search';
import { authApi } from '@/api/auth';
import { useAuthStore } from '@/stores/auth';
import type { InstitutionListParams } from '@/types/api';

export const queryKeys = {
  me: ['me'] as const,
  zones: ['geography', 'zones'] as const,
  cities: (zoneId?: string) => ['geography', 'cities', zoneId ?? 'all'] as const,
  subCities: (cityId?: string) => ['geography', 'subcities', cityId ?? 'all'] as const,
  dashboard: (zoneId?: string | null) => ['dashboard', zoneId ?? 'scope'] as const,
  search: (query: string, lang: 'am' | 'en') => ['search', query, lang] as const,
  notifications: ['notifications'] as const,
  institutions: (params: InstitutionListParams) => ['institutions', params] as const,
};

export function useMe() {
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated');
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: authApi.me,
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
  });
}

export function useZones() {
  return useQuery({
    queryKey: queryKeys.zones,
    queryFn: geographyApi.zones,
    staleTime: 60 * 60_000,
  });
}

export function useCities(zoneId?: string) {
  return useQuery({
    queryKey: queryKeys.cities(zoneId),
    queryFn: () => geographyApi.cities(zoneId),
    enabled: Boolean(zoneId),
    staleTime: 60 * 60_000,
  });
}

export function useSubCities(cityId?: string) {
  return useQuery({
    queryKey: queryKeys.subCities(cityId),
    queryFn: () => geographyApi.subCities(cityId),
    enabled: Boolean(cityId),
    staleTime: 60 * 60_000,
  });
}

export function useDashboardSummary(zoneId?: string | null) {
  return useQuery({
    queryKey: queryKeys.dashboard(zoneId),
    queryFn: () => dashboardApi.summary(zoneId),
    placeholderData: keepPreviousData,
  });
}

export function useGlobalSearch(query: string, lang: 'am' | 'en' = 'am') {
  return useQuery({
    queryKey: queryKeys.search(query, lang),
    queryFn: () => searchApi.search(query, lang),
    enabled: query.trim().length >= 2,
    staleTime: 30_000,
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: queryKeys.notifications,
    queryFn: notificationsApi.list,
    staleTime: 60_000,
  });
}

export function useInstitutions(params: InstitutionListParams) {
  return useQuery({
    queryKey: queryKeys.institutions(params),
    queryFn: () => institutionsApi.list(params),
    placeholderData: keepPreviousData,
  });
}
