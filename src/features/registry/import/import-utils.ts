import * as XLSX from 'xlsx';
import type { InstitutionType, LandStatus, SubCity, SubCityAlias, Zone } from '@/types';
import type { InstitutionListItem } from '@/types/api';
import { amharicIncludes, normalizeAmharic, similarityScore } from '@/lib/amharic';
import { exportExcel } from '@/lib/export';

export type ImportFieldKey =
  | 'nameAm'
  | 'nameEn'
  | 'zone'
  | 'subCityKebele'
  | 'areaSqm'
  | 'yearFounded'
  | 'landStatus'
  | 'hasMap'
  | 'phone'
  | 'notes';

export const IMPORT_FIELDS: ImportFieldKey[] = [
  'nameAm',
  'nameEn',
  'zone',
  'subCityKebele',
  'areaSqm',
  'yearFounded',
  'landStatus',
  'hasMap',
  'phone',
  'notes',
];

export const TEMPLATE_HEADERS: Record<InstitutionType, string[]> = {
  masjid: [
    'የመስጂዱ ስም',
    'የሚገኝበት ዞን',
    'ክ/ከተማ/ቀበሌ',
    'የቦታው ስፋት በካ.ሜ',
    'የተመሰረተበት ዓ.ም',
    'የመስጂዱ ይዞታ',
    'ካርታ አለው/የለውም',
    'ምርመራ',
  ],
  madrasa: ['የተቋሙ ስም', 'የሚገኝበት ዞን', 'ክ/ከተማ/ቀበሌ', 'የቦታው ስፋት በካ.ሜ', 'የተመሰረተበት ዓ.ም', 'የይዞታ ሁኔታ', 'ምርመራ'],
  harima: ['የተቋሙ ስም', 'የሚገኝበት ዞን', 'ክ/ከተማ/ቀበሌ', 'የቦታው ስፋት በካ.ሜ', 'የተመሰረተበት ዓ.ም', 'የይዞታ ሁኔታ', 'ምርመራ'],
  iddir: ['የተቋሙ ስም', 'የሚገኝበት ዞን', 'ክ/ከተማ/ቀበሌ', 'የተመሰረተበት ዓ.ም', 'ምርመራ'],
  school: ['የትምህርት ቤቱ ስም', 'የሚገኝበት ዞን', 'ክ/ከተማ/ቀበሌ', 'የቦታው ስፋት በካ.ሜ', 'የተመሰረተበት ዓ.ም', 'ስልክ ቁጥር', 'ምርመራ'],
  charity: ['የበጎ አድራጎት ስም', 'የሚገኝበት ዞን', 'ክ/ከተማ/ቀበሌ', 'የተመሰረተበት ዓ.ም', 'ስልክ ቁጥር', 'ምርመራ'],
  income_property: ['የንብረቱ ስም', 'የሚገኝበት ዞን', 'ክ/ከተማ/ቀበሌ', 'የቦታው ስፋት በካ.ሜ', 'የይዞታ ሁኔታ', 'ስልክ ቁጥር', 'ምርመራ'],
};

export async function downloadBlankTemplate(type: InstitutionType) {
  const headers = TEMPLATE_HEADERS[type] ?? TEMPLATE_HEADERS.masjid;
  await exportExcel(`majlis-${type}-template.xlsx`, headers, [], type);
}

export function autoMapHeader(header: string): ImportFieldKey | '' {
  const h = normalizeAmharic(header);
  if (h.includes('ስም') && (h.includes('english') || h.includes('እንግሊዝ'))) return 'nameEn';
  if (h.includes('መስጂዱ ስም') || h.includes('የተቋሙ ስም') || h.includes('ትምህርት ቤቱ ስም') || h.includes('ንብረቱ ስም') || h.includes('በጎ አድራጎት ስም') || h === 'name') {
    return 'nameAm';
  }
  if (h.includes('ዞን') || h === 'zone') return 'zone';
  if (h.includes('ክ/ከተማ') || h.includes('ቀበሌ') || h.includes('subcity')) return 'subCityKebele';
  if (h.includes('ስፋት') || h.includes('ካ.ሜ') || h.includes('area')) return 'areaSqm';
  if (h.includes('የተመሰረተ') || h.includes('ዓ.ም') || h.includes('year')) return 'yearFounded';
  if (h.includes('ይዞታ') || h.includes('land')) return 'landStatus';
  if (h.includes('ካርታ')) return 'hasMap';
  if (h.includes('ስልክ') || h.includes('phone')) return 'phone';
  if (h.includes('ምርመራ') || h.includes('remark') || h.includes('note')) return 'notes';
  return '';
}

export interface ParsedSheet {
  name: string;
  headers: string[];
  rows: string[][];
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSheet[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    const headers = (matrix[0] ?? []).map((cell) => String(cell ?? '').trim());
    const rows = matrix
      .slice(1)
      .filter((row) => row.some((cell) => String(cell ?? '').trim() !== ''))
      .map((row) => headers.map((_, idx) => String(row[idx] ?? '').trim()));
    return { name, headers, rows };
  });
}

export interface ValidatedImportRow {
  rowIndex: number;
  nameAm: string;
  nameEn?: string;
  zoneId?: string;
  zoneRaw: string;
  subCityId?: string;
  subCitySuggestion?: { id: string; label: string };
  subCityRaw: string;
  kebele?: string;
  areaSqm?: number;
  yearFounded?: number;
  landStatus: LandStatus;
  phone?: string;
  notes?: string;
  errors: string[];
  warnings: string[];
  ignored: boolean;
  duplicateId?: string;
}

function parseLandStatus(raw: string, hasMapRaw: string): LandStatus {
  const text = normalizeAmharic(`${raw} ${hasMapRaw}`);
  if (text.includes('የለውም') || text.includes('no_map')) return 'no_map';
  if (text.includes('አለው') || text.includes('ካርታ') || text.includes('has_map')) return 'has_map';
  if (text.includes('ወቅፍ') || text.includes('waqf')) return 'waqf';
  if (text.includes('ግዢ') || text.includes('purchase')) return 'purchased';
  if (text.includes('ኪራይ') || text.includes('rent')) return 'rented';
  return 'other';
}

export function validateImportRows(
  rows: string[][],
  headers: string[],
  mapping: Record<number, ImportFieldKey | ''>,
  zones: Zone[],
  subCities: SubCity[],
  aliases: SubCityAlias[],
  existing: InstitutionListItem[],
): ValidatedImportRow[] {
  const getVal = (row: string[], key: ImportFieldKey) => {
    const idx = headers.findIndex((_, i) => mapping[i] === key);
    return idx >= 0 ? (row[idx] ?? '').trim() : '';
  };

  return rows.map((row, index) => {
    const errors: string[] = [];
    const warnings: string[] = [];

    const nameAm = getVal(row, 'nameAm');
    const nameEn = getVal(row, 'nameEn') || undefined;
    const zoneRaw = getVal(row, 'zone');
    const subCityRaw = getVal(row, 'subCityKebele');
    const areaRaw = getVal(row, 'areaSqm');
    const yearRaw = getVal(row, 'yearFounded');
    const landRaw = getVal(row, 'landStatus');
    const hasMapRaw = getVal(row, 'hasMap');
    const phoneRaw = getVal(row, 'phone');
    const notes = getVal(row, 'notes') || undefined;

    if (!nameAm) errors.push('missingName');

    let zoneId: string | undefined;
    if (zoneRaw) {
      if (amharicIncludes(zoneRaw, 'መስጂድ')) {
        warnings.push('masjidInZone');
      }
      const matchedZone = zones.find(
        (z) => amharicIncludes(z.nameAm, zoneRaw) || amharicIncludes(z.nameEn, zoneRaw),
      );
      zoneId = matchedZone?.id;
    }

    let subCityId: string | undefined;
    let subCitySuggestion: { id: string; label: string } | undefined;
    let kebele: string | undefined;
    if (subCityRaw) {
      const [scPart, kebelePart] = subCityRaw.split(/[፣,]/).map((s) => s.trim());
      kebele = kebelePart || undefined;
      const targetPart = scPart || subCityRaw;
      const directAlias = aliases.find(
        (a) =>
          normalizeAmharic(a.alias) === normalizeAmharic(subCityRaw) ||
          normalizeAmharic(a.alias) === normalizeAmharic(targetPart),
      );
      const directSubCity = subCities.find(
        (sc) =>
          normalizeAmharic(sc.nameAm) === normalizeAmharic(targetPart) ||
          normalizeAmharic(sc.nameEn) === normalizeAmharic(targetPart) ||
          (targetPart.length >= 3 &&
            (amharicIncludes(targetPart, sc.nameAm) || amharicIncludes(targetPart, sc.nameEn))),
      );
      if (directAlias) {
        subCityId = directAlias.subCityId;
      } else if (directSubCity) {
        subCityId = directSubCity.id;
      } else {
        // Fuzzy spelling suggestion
        let bestScore = 0;
        let bestSc: SubCity | undefined;
        subCities.forEach((sc) => {
          const s = similarityScore(subCityRaw, sc.nameAm);
          if (s > bestScore) {
            bestScore = s;
            bestSc = sc;
          }
        });
        if (bestSc && bestScore >= 0.45) {
          subCitySuggestion = { id: bestSc.id, label: bestSc.nameAm };
        }
        warnings.push('unknownSubCity');
      }
    }

    const areaNum = areaRaw ? Number(areaRaw.replace(/,/g, '')) : undefined;
    const areaSqm = areaNum && Number.isFinite(areaNum) && areaNum > 0 ? areaNum : undefined;
    if (!areaSqm) warnings.push('missingArea');

    const yearNum = yearRaw ? Number(yearRaw) : undefined;
    const yearFounded = yearNum && Number.isFinite(yearNum) && yearNum > 1800 ? yearNum : undefined;
    if (!yearFounded) warnings.push('missingYear');

    let phone: string | undefined = phoneRaw || undefined;
    if (phone && /^[79]\d{8}$/.test(phone.replace(/\s+/g, ''))) {
      warnings.push('phoneMissingZero');
      phone = `0${phone.replace(/\s+/g, '')}`;
    }

    const duplicate = nameAm
      ? existing.find(
          (item) =>
            amharicIncludes(item.nameAm, nameAm) &&
            (!subCityId || item.subCityId === subCityId),
        )
      : undefined;
    if (duplicate) warnings.push('probableDuplicate');

    return {
      rowIndex: index + 2,
      nameAm,
      nameEn,
      zoneId,
      zoneRaw,
      subCityId,
      subCitySuggestion,
      subCityRaw,
      kebele,
      areaSqm,
      yearFounded,
      landStatus: parseLandStatus(landRaw, hasMapRaw),
      phone,
      notes,
      errors,
      warnings,
      ignored: false,
      duplicateId: duplicate?.id,
    };
  });
}
