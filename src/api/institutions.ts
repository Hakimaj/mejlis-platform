import { api, buildQuery } from '@/api/client';
import type { Document, InstitutionType } from '@/types';
import type {
  BulkInstitutionInput,
  DocumentUploadInput,
  DuplicateMatch,
  ImportInstitutionRow,
  ImportSummary,
  InstitutionDetail,
  InstitutionInput,
  InstitutionListItem,
  InstitutionListParams,
  Paginated,
} from '@/types/api';

export const institutionsApi = {
  list: (params: InstitutionListParams = {}) =>
    api.get<Paginated<InstitutionListItem>>(
      `/institutions${buildQuery({
        type: params.type,
        q: params.q,
        zoneId: params.zoneId,
        cityId: params.cityId,
        subCityId: params.subCityId,
        status: params.status,
        landStatus: params.landStatus,
        approvalStatus: params.approvalStatus,
        yearFrom: params.yearFrom,
        yearTo: params.yearTo,
        areaMin: params.areaMin,
        areaMax: params.areaMax,
        missingData: params.missingData ? 'true' : undefined,
        hasMapDoc: params.hasMapDoc ? 'true' : undefined,
        page: params.page,
        pageSize: params.pageSize,
        sortBy: params.sortBy,
        sortDir: params.sortDir,
      })}`,
    ),
  detail: (id: string) => api.get<InstitutionDetail>(`/institutions/${id}`),
  checkDuplicate: (params: { name: string; subCityId?: string; excludeId?: string }) =>
    api.get<DuplicateMatch[]>(`/institutions/check-duplicate${buildQuery(params)}`),
  create: (input: InstitutionInput) => api.post<InstitutionListItem>('/institutions', input),
  update: (id: string, input: Partial<InstitutionInput>) =>
    api.patch<InstitutionListItem>(`/institutions/${id}`, input),
  remove: (id: string) => api.delete<void>(`/institutions/${id}`),
  bulk: (input: BulkInstitutionInput) => api.post<{ affected: number }>('/institutions/bulk', input),
  importRows: (type: InstitutionType, rows: ImportInstitutionRow[]) =>
    api.post<ImportSummary>('/institutions/import', { type, rows }),
  uploadDocument: (institutionId: string, input: DocumentUploadInput) =>
    api.post<Document>(`/institutions/${institutionId}/documents`, input),
  verifyDocument: (documentId: string, verified: boolean) =>
    api.patch<Document>(`/documents/${documentId}`, { verified }),
  deleteDocument: (documentId: string) => api.delete<void>(`/documents/${documentId}`),
};
