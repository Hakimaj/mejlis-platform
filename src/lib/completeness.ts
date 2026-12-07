import type { Institution } from '@/types';

export type MissingFieldKey =
  | 'nameEn'
  | 'subCityId'
  | 'kebele'
  | 'coordinates'
  | 'areaSqm'
  | 'yearFounded'
  | 'documents'
  | 'notes';

export interface CompletenessResult {
  percent: number;
  filled: number;
  total: number;
  missing: MissingFieldKey[];
  nextHintKey: MissingFieldKey | null;
  nextPercent: number;
}

export function computeInstitutionCompleteness(
  institution: Partial<Institution>,
  documentCount = 0,
): CompletenessResult {
  const checks: Array<{ key: MissingFieldKey; ok: boolean }> = [
    { key: 'nameEn', ok: Boolean(institution.nameEn?.trim()) },
    { key: 'subCityId', ok: Boolean(institution.subCityId) },
    { key: 'kebele', ok: Boolean(institution.kebele?.trim()) },
    {
      key: 'coordinates',
      ok: typeof institution.lat === 'number' && typeof institution.lng === 'number',
    },
    {
      key: 'areaSqm',
      ok: typeof institution.areaSqm === 'number' && institution.areaSqm > 0,
    },
    {
      key: 'yearFounded',
      ok: typeof institution.yearFounded === 'number' && institution.yearFounded > 1800,
    },
    { key: 'documents', ok: documentCount > 0 },
    { key: 'notes', ok: Boolean(institution.notes?.trim()) },
  ];

  // Core required fields (nameAm, zoneId, cityId, landStatus, status) count as base 2 points
  const baseFilled =
    institution.nameAm?.trim() && institution.zoneId && institution.cityId ? 2 : 0;
  const total = checks.length + 2;
  const missing = checks.filter((item) => !item.ok).map((item) => item.key);
  const filled = baseFilled + (checks.length - missing.length);
  const percent = Math.round((filled / total) * 100);
  const nextHintKey = missing[0] ?? null;
  const nextPercent = nextHintKey ? Math.round(((filled + 1) / total) * 100) : percent;

  return { percent, filled, total, missing, nextHintKey, nextPercent };
}
