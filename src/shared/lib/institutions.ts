import type { Institution } from '@/types';
import type { NearbyInstitution, PublicInstitution } from '@/types/api';

const EARTH_RADIUS_KM = 6371;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(lat2 - lat1);
  const dLng = radians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isPublicInstitutionVisible(item: Institution) {
  return (
    item.approvalStatus === 'approved' &&
    item.status === 'active' &&
    item.publicVisible === true &&
    typeof item.lat === 'number' &&
    typeof item.lng === 'number' &&
    ['masjid', 'madrasa', 'school', 'charity'].includes(item.type)
  );
}

export function normalizeInstitutionSearch(value: string) {
  return value
    .toLocaleLowerCase()
    .replace(/[፡።፤]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function toPublicInstitution(
  item: Institution,
  names: {
    zoneNameAm: string;
    zoneNameEn: string;
    subCityNameAm?: string;
    subCityNameEn?: string;
  },
  imamName?: string,
): PublicInstitution {
  return {
    id: item.id,
    type: item.type,
    nameAm: item.nameAm,
    nameEn: item.nameEn,
    ...names,
    kebele: item.kebele,
    lat: item.lat!,
    lng: item.lng!,
    publicPhone: item.publicPhone,
    jumuahTime: item.jumuahTime,
    eidPrayerNote: item.eidPrayerNote,
    amenities: item.amenities ?? [],
    khutbahLanguages: item.khutbahLanguages ?? [],
    publicDescriptionAm: item.publicDescriptionAm,
    publicDescriptionEn: item.publicDescriptionEn,
    photos: (item.photos ?? []).slice(0, 6),
    publicNotes: item.publicNotes,
    imamName,
  };
}

export function publicInstitutionsNearby(
  items: NearbyInstitution[],
  radiusKm: number,
): NearbyInstitution[] {
  return items.filter((item) => item.distanceKm <= radiusKm);
}
