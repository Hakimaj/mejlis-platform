import { api, buildQuery } from '@/api/client';
import type { InstitutionListItem, InstitutionListParams, Paginated } from '@/types/api';

export const institutionsApi = {
  list: (params: InstitutionListParams = {}) =>
    api.get<Paginated<InstitutionListItem>>(
      `/institutions${buildQuery({
        type: params.type,
        q: params.q,
        zoneId: params.zoneId,
        subCityId: params.subCityId,
        status: params.status,
        landStatus: params.landStatus,
        page: params.page,
        pageSize: params.pageSize,
        sortBy: params.sortBy,
        sortDir: params.sortDir,
      })}`,
    ),
};
