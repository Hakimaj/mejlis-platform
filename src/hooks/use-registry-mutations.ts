import { useMutation, useQueryClient } from '@tanstack/react-query';
import { institutionsApi } from '@/api/institutions';
import { queryKeys } from './use-api-queries';
import type { InstitutionType } from '@/types';
import type {
  BulkInstitutionInput,
  DocumentUploadInput,
  ImportInstitutionRow,
  InstitutionInput,
} from '@/types/api';

export function useInstitutionMutations(institutionId?: string) {
  const qc = useQueryClient();
  const invalidateAll = () => {
    void qc.invalidateQueries({ queryKey: ['institutions'] });
    void qc.invalidateQueries({ queryKey: ['dashboard'] });
    void qc.invalidateQueries({ queryKey: ['notifications'] });
    if (institutionId) {
      void qc.invalidateQueries({ queryKey: queryKeys.institutionDetail(institutionId) });
    }
  };

  const create = useMutation({
    mutationFn: (input: InstitutionInput) => institutionsApi.create(input),
    onSuccess: invalidateAll,
  });

  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<InstitutionInput> }) =>
      institutionsApi.update(id, input),
    onSuccess: invalidateAll,
  });

  const remove = useMutation({
    mutationFn: (id: string) => institutionsApi.remove(id),
    onSuccess: invalidateAll,
  });

  const bulk = useMutation({
    mutationFn: (input: BulkInstitutionInput) => institutionsApi.bulk(input),
    onSuccess: invalidateAll,
  });

  const importRows = useMutation({
    mutationFn: ({ type, rows }: { type: InstitutionType; rows: ImportInstitutionRow[] }) =>
      institutionsApi.importRows(type, rows),
    onSuccess: invalidateAll,
  });

  const uploadDoc = useMutation({
    mutationFn: ({ id, input }: { id: string; input: DocumentUploadInput }) =>
      institutionsApi.uploadDocument(id, input),
    onSuccess: invalidateAll,
  });

  const verifyDoc = useMutation({
    mutationFn: ({ docId, verified }: { docId: string; verified: boolean }) =>
      institutionsApi.verifyDocument(docId, verified),
    onSuccess: invalidateAll,
  });

  const deleteDoc = useMutation({
    mutationFn: (docId: string) => institutionsApi.deleteDocument(docId),
    onSuccess: invalidateAll,
  });

  return { create, update, remove, bulk, importRows, uploadDoc, verifyDoc, deleteDoc };
}
