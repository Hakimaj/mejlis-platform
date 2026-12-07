import { describe, expect, it } from 'vitest';
import { subCities, subCityAliases, zones } from '@/mocks/seed/geography';
import { institutions } from '@/mocks/seed/institutions';
import { autoMapHeader, validateImportRows } from '../import-utils';

describe('Excel import wizard utilities', () => {
  it('auto-maps council Amharic headers', () => {
    expect(autoMapHeader('የመስጂዱ ስም')).toBe('nameAm');
    expect(autoMapHeader('የሚገኝበት ዞን')).toBe('zone');
    expect(autoMapHeader('ክ/ከተማ/ቀበሌ')).toBe('subCityKebele');
    expect(autoMapHeader('የቦታው ስፋት በካ.ሜ')).toBe('areaSqm');
    expect(autoMapHeader('የተመሰረተበት ዓ.ም')).toBe('yearFounded');
    expect(autoMapHeader('የመስጂዱ ይዞታ')).toBe('landStatus');
    expect(autoMapHeader('ካርታ አለው/የለውም')).toBe('hasMap');
    expect(autoMapHeader('ምርመራ')).toBe('notes');
  });

  it('flags missing fields, zone text issues, phone leading zero, and sub-city spelling suggestions', () => {
    const headers = [
      'የመስጂዱ ስም',
      'የሚገኝበት ዞን',
      'ክ/ከተማ/ቀበሌ',
      'የቦታው ስፋት በካ.ሜ',
      'የተመሰረተበት ዓ.ም',
      'ስልክ ቁጥር',
    ];
    const mapping = {
      0: 'nameAm',
      1: 'zone',
      2: 'subCityKebele',
      3: 'areaSqm',
      4: 'yearFounded',
      5: 'phone',
    } as const;

    const existing = institutions.map((inst) => ({
      ...inst,
      zoneNameAm: 'ባሕር ዳር',
    }));

    const rows = [
      ['', 'መስጂድ', 'ዳ/ምንልክ', '', '', '911234567'],
      ['ጃሚዓ መስጊድ', 'ባሕር ዳር', 'ዳ/ሚንለክ', '1200', '1995', '0911234567'],
      ['ጃሚዓ መስጊድ', 'ባሕር ዳር', 'ፋሲሎ', '1200', '1995', '0911234567'],
    ];

    const validated = validateImportRows(
      rows,
      headers,
      mapping,
      zones,
      subCities,
      subCityAliases,
      existing,
    );

    expect(validated[0].errors).toContain('missingName');
    expect(validated[0].warnings).toEqual(
      expect.arrayContaining([
        'masjidInZone',
        'unknownSubCity',
        'missingArea',
        'missingYear',
        'phoneMissingZero',
      ]),
    );
    expect(validated[0].phone).toBe('0911234567');
    expect(validated[0].subCitySuggestion).toBeDefined();

    // Alias "ዳ/ሚንለክ" should resolve directly to sc-03 without unknownSubCity warning
    expect(validated[1].subCityId).toBe('sc-03');
    expect(validated[2].subCityId).toBe('sc-01');
    expect(validated[2].warnings).toContain('probableDuplicate');
  });
});
