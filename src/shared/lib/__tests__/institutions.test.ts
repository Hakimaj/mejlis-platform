import { describe, expect, it } from 'vitest';
import type { Institution } from '@/types';
import {
  haversineKm,
  isPublicInstitutionVisible,
  normalizeInstitutionSearch,
  publicInstitutionsNearby,
  toPublicInstitution,
} from '@/lib/institutions';

function institution(overrides: Partial<Institution>): Institution {
  return {
    id: 'test',
    type: 'masjid',
    nameAm: 'መስጊድ',
    zoneId: 'z-bahirdar',
    cityId: 'c-bahirdar',
    landStatus: 'has_map',
    status: 'active',
    approvalStatus: 'approved',
    publicVisible: true,
    lat: 11.594,
    lng: 37.390,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    createdBy: 'u-super',
    ...overrides,
  };
}

describe('public institution utilities', () => {
  it('haversine returns a known distance between Bahir Dar and a nearby point', () => {
    const distance = haversineKm(11.594, 37.390, 11.604, 37.400);
    expect(distance).toBeGreaterThan(1);
    expect(distance).toBeLessThan(2);
  });

  it('applies all public visibility conditions', () => {
    expect(isPublicInstitutionVisible(institution({}))).toBe(true);
    expect(isPublicInstitutionVisible(institution({ publicVisible: false }))).toBe(false);
    expect(isPublicInstitutionVisible(institution({ approvalStatus: 'pending' }))).toBe(false);
    expect(isPublicInstitutionVisible(institution({ status: 'inactive' }))).toBe(false);
    expect(isPublicInstitutionVisible(institution({ lat: undefined }))).toBe(false);
  });

  it('normalizes search text and applies nearby radius', () => {
    expect(normalizeInstitutionSearch('  Fasilo   Mosque ')).toBe('fasilo mosque');
    expect(publicInstitutionsNearby([
      { id: 'a', type: 'masjid', nameAm: 'A', zoneNameAm: '', zoneNameEn: '', lat: 1, lng: 1, amenities: [], khutbahLanguages: [], photos: [], distanceKm: 1 },
      { id: 'b', type: 'masjid', nameAm: 'B', zoneNameAm: '', zoneNameEn: '', lat: 1, lng: 1, amenities: [], khutbahLanguages: [], photos: [], distanceKm: 6 },
    ], 5)).toHaveLength(1);
  });

  it('public DTO excludes private institution and person fields', () => {
    const item = institution({
      notes: 'private note',
      contactPhone: '+251911111111',
      managerPhone: '+251922222222',
      publicPhone: '+251933333333',
    });
    const dto = toPublicInstitution(item, {
      zoneNameAm: 'Bahir Dar',
      zoneNameEn: 'Bahir Dar',
    });
    const serialized = JSON.stringify(dto);
    expect(serialized).not.toContain('private note');
    expect(serialized).not.toContain('+251911111111');
    expect(serialized).not.toContain('+251922222222');
  });
});
