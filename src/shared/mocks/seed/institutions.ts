import type {
  ApprovalStatus,
  Institution,
  InstitutionStatus,
  InstitutionType,
  LandStatus,
} from '@/types';
import { pickMedia } from '@/shared/media/catalog';
import type { MediaTag } from '@/shared/media/catalog';
import { cities, subCities, zones } from './geography';

const NOW = new Date();

function isoDaysAgo(days: number) {
  const date = new Date(NOW);
  date.setDate(date.getDate() - days);
  date.setHours(9, 0, 0, 0);
  return date.toISOString();
}

const MASJID_NAMES = [
  'ጃሚዓ መስጊድ',
  'መስጊድ አል-ኑር',
  'መስጊድ አል-ራህማ',
  'መስጊድ አል-ፈላህ',
  'መስጊድ ታቅዋ',
  'መስጊድ ኢማን',
  'መስጊድ ሂዳያ',
  'መስጊድ ነጃሺ',
  'መስጊድ ቢስሚላህ',
  'መስጊድ አል-አክሳ',
  'መስጊድ ሰላም',
  'መስጊድ አል-ቀድር',
  'መስጊድ አል-ሰብር',
  'መስጊድ አል-ሽፋ',
  'መስጊድ ኡሙራ',
  'መስጊድ አቡበከር',
  'መስጊድ ዑመር',
  'መስጊድ ዑስማን',
  'መስጊድ ዓሊ',
  'መስጊድ አል-ሃዲ',
  'መስጊድ አል-ባሪ',
  'መስጊድ አል-ሙህሲን',
  'መስጊድ አል-ጃሚል',
  'መስጊድ አል-ሳብሪን',
  'መስጊድ አሽ-ሹክር',
  'መስጊድ አል-ሃቅ',
  'መስጊድ ኑር አል-ኢስላም',
  'መስጊድ አል-ቅዱስ',
  'መስጊድ አል-አወል',
  'መስጊድ አታውባ',
  'መስጊድ አል-መርዋ',
  'መስጊድ አል-ሰፋ',
  'መስጊድ አል-ጃና',
  'ጃሚዓ መስጊድ',
];

const LAND_STATUSES: LandStatus[] = [
  'has_map',
  'no_map',
  'waqf',
  'purchased',
  'rented',
  'other',
];
const STATUSES: InstitutionStatus[] = [
  'active',
  'active',
  'active',
  'under_construction',
  'active',
  'disputed',
  'active',
  'inactive',
  'ordered_to_demolish',
  'active',
];
const APPROVALS: ApprovalStatus[] = [
  'approved',
  'approved',
  'approved',
  'pending',
  'approved',
  'approved',
  'draft',
  'approved',
  'approved',
  'rejected',
];

interface BaseInput
  extends Pick<Institution, 'id' | 'type' | 'nameAm' | 'zoneId' | 'cityId'> {
  [key: string]: unknown;
}

let fallbackIndex = 0;

function makeInstitution(input: BaseInput): Institution {
  fallbackIndex += 1;
  const index = fallbackIndex;
  const created = isoDaysAgo(45 + ((index * 13) % 320));
  const defaults: Omit<Institution, 'id' | 'type' | 'nameAm' | 'zoneId' | 'cityId'> = {
    kebele: `ቀበሌ ${(index % 15) + 1}`,
    areaSqm: index % 11 === 0 ? undefined : 180 + ((index * 137) % 900),
    yearFounded: 1995 + (index % 29),
    landStatus: LAND_STATUSES[index % LAND_STATUSES.length],
    status: STATUSES[index % STATUSES.length],
    approvalStatus: APPROVALS[index % APPROVALS.length],
    lat: 11.55 + (index % 10) * 0.009,
    lng: 37.33 + (index % 7) * 0.011,
    createdAt: created,
    updatedAt: created,
    createdBy: index % 3 === 0 ? 'u-zone' : 'u-super',
  };
  return { ...defaults, ...input } as Institution;
}

export const masjids: Institution[] = MASJID_NAMES.map((name, index) => {
  const subCity = subCities[index === 33 ? 0 : index % subCities.length];
  return makeInstitution({
    id: `inst-m-${String(index + 1).padStart(3, '0')}`,
    type: 'masjid',
    nameAm: name,
    zoneId: 'z-bahirdar',
    cityId: 'c-bahirdar',
    subCityId: subCity.id,
    kebele: `ቀበሌ ${(index % 18) + 1}`,
    notes: index === 33 ? 'ከላይ ካለው መዝገብ ጋር ተመሳሳይ ስም ያለው መዝገብ።' : undefined,
  });
});

const otherSeeds: Array<{
  type: InstitutionType;
  nameAm: string;
  extra?: Partial<Institution>;
}> = [
  { type: 'madrasa', nameAm: 'መድረሳ ኑር', extra: { level: 'የመጀመሪያ ደረጃ', parentInstitutionId: 'inst-m-001' } },
  { type: 'madrasa', nameAm: 'መድረሳ አል-ፉርቃን', extra: { level: 'የመካከለኛ ደረጃ', parentInstitutionId: 'inst-m-002' } },
  { type: 'madrasa', nameAm: 'መድረሳ ኢብኑ ከሲር', extra: { level: 'የመጀመሪያ ደረጃ', parentInstitutionId: 'inst-m-005' } },
  { type: 'madrasa', nameAm: 'መድረሳ ቡኻሪ', extra: { level: 'የመካከለኛ ደረጃ', parentInstitutionId: 'inst-m-008' } },
  { type: 'madrasa', nameAm: 'መድረሳ ታህፊዝ አል-ቁርአን', extra: { level: 'ታህፊዝ', parentInstitutionId: 'inst-m-012' } },
  { type: 'madrasa', nameAm: 'መድረሳ አል-ሰላም', extra: { level: 'የመጀመሪያ ደረጃ', parentInstitutionId: 'inst-m-021' } },
  { type: 'harima', nameAm: 'ሀሪማ መስጊድ አል-ኑር', extra: { areaSqm: 1200, landStatus: 'waqf', parentInstitutionId: 'inst-m-002' } },
  { type: 'harima', nameAm: 'ሀሪማ ጃሚዓ መስጊድ', extra: { areaSqm: 2400, landStatus: 'waqf', parentInstitutionId: 'inst-m-001' } },
  { type: 'harima', nameAm: 'ሀሪማ አል-ራህማ', extra: { areaSqm: 860, landStatus: 'no_map', parentInstitutionId: 'inst-m-003' } },
  { type: 'harima', nameAm: 'ሀሪማ ነጃሺ', extra: { areaSqm: 1450, landStatus: 'has_map', parentInstitutionId: 'inst-m-008' } },
  { type: 'iddir', nameAm: 'ኢድር አል-ኑር', extra: { parentInstitutionId: 'inst-m-002' } },
  { type: 'iddir', nameAm: 'ኢድር ሰላም', extra: { parentInstitutionId: 'inst-m-011' } },
  { type: 'iddir', nameAm: 'ኢድር ተስፋ', extra: { parentInstitutionId: 'inst-m-019' } },
  { type: 'iddir', nameAm: 'ኢድር አብርሃም', extra: { parentInstitutionId: 'inst-m-024' } },
  {
    type: 'school',
    nameAm: 'የእስላማዊ ትምህርት ቤት ኑር',
    extra: { level: 'የመጀመሪያ ደረጃ', managerName: 'አቶ አብዱላሂ መሐመድ', managerPhone: '+251911234501' },
  },
  {
    type: 'school',
    nameAm: 'የእስላማዊ ትምህርት ቤት አል-ፋጅር',
    extra: { level: 'መዋለ ህጻናት', managerName: 'ወ/ሮ ሀፍሳ ዑመር', managerPhone: '+251912345602' },
  },
  {
    type: 'school',
    nameAm: 'የእስላማዊ ትምህርት ቤት ሰላም',
    extra: { level: 'የመካከለኛ ደረጃ', managerName: 'አቶ ዩሱፍ ናሲር', managerPhone: '+251913456703' },
  },
  {
    type: 'charity',
    nameAm: 'የአማራ እስላማዊ በጎ አድራጎት',
    extra: { coordinatorName: 'ሼክ ኢብራሂም ሀሰን', coordinatorPhone: '+251914567804' },
  },
  {
    type: 'charity',
    nameAm: 'አል-ኢህሳን የልማት ድርጅት',
    extra: { coordinatorName: 'ወ/ሮ አሚና ሰሊም', coordinatorPhone: '+251915678905' },
  },
  {
    type: 'charity',
    nameAm: 'የየቲሞችና ሴቶች ድጋፍ ማህበር',
    extra: { coordinatorName: 'ወ/ሮ ማርያም ዑስማን', coordinatorPhone: '+251916789006' },
  },
  {
    type: 'income_property',
    nameAm: 'የጃሚዓ መስጊድ ሱቅ',
    extra: { acquiredBy: 'waqf', usedFor: 'የመስጊድ ጥገና ገቢ', contactPhone: '+251917890107' },
  },
  {
    type: 'income_property',
    nameAm: 'የአል-ኑር መስጊድ ህንፃ',
    extra: { acquiredBy: 'around_masjid', usedFor: 'የሰራተኞች ደመወዝ', contactPhone: '+251918901208' },
  },
  {
    type: 'income_property',
    nameAm: 'የሀሪማ እርሻ መሬት',
    extra: { acquiredBy: 'waqf', usedFor: 'የመስጊድ የዕለት ተዕለት ወጪ' },
  },
  {
    type: 'income_property',
    nameAm: 'የባሕር ዳር ንግድ ቤት',
    extra: { acquiredBy: 'purchase', usedFor: 'የትምህርት ድጋፍ', contactPhone: '+251919012309' },
  },
];

export const otherInstitutions: Institution[] = otherSeeds.map((seed, index) => {
  const subCity = subCities[(index + 3) % subCities.length];
  return makeInstitution({
    id: `inst-o-${String(index + 1).padStart(3, '0')}`,
    type: seed.type,
    nameAm: seed.nameAm,
    zoneId: 'z-bahirdar',
    cityId: 'c-bahirdar',
    subCityId: subCity.id,
    ...seed.extra,
  });
});

export const regionalMasjids: Institution[] = zones
  .filter((zone) => zone.id !== 'z-bahirdar')
  .map((zone, index) => {
    const city = cities.find((item) => item.zoneId === zone.id) ?? cities[0];
    const regionalCoordinates: Record<string, [number, number]> = {
      'z-north-gondar': [12.600, 37.470],
      'z-south-wollo': [11.130, 39.630],
      'z-east-gojjam': [10.330, 37.720],
    };
    const [lat, lng] = regionalCoordinates[zone.id] ?? [11.6 + index * 0.35, 37.4 + index * 0.28];
    return makeInstitution({
      id: `inst-m-r${index + 1}`,
      type: 'masjid',
      nameAm: `${city.nameAm} ጃሚዓ መስጊድ`,
      nameEn: `${city.nameEn} Jamia Masjid`,
      zoneId: zone.id,
      cityId: city.id,
      kebele: 'የከተማ መሀል',
      areaSqm: 400 + index * 85,
      yearFounded: 1985 + index * 2,
      lat,
      lng,
      status: index === 4 ? 'under_construction' : 'active',
      approvalStatus: 'approved',
    });
  });

// Approximate mock coordinates; replace with surveyed coordinates in production.
const publicMasjidNames = [
  'Masjid Al-Jamia',
  'Al-Noor Mosque',
  'Al-Rahma Mosque',
  'Al-Falah Mosque',
  'Taqwa Mosque',
  'Iman Mosque',
  'Hidaya Mosque',
  'Najashi Mosque',
  'Bismillah Mosque',
  'Al-Aqsa Mosque',
  'Salam Mosque',
  'Al-Qadr Mosque',
  'Al-Sabr Mosque',
  'Al-Shifa Mosque',
];

export function institutionMediaTags(type: InstitutionType): MediaTag[] {
  if (type === 'masjid') return ['mosque-exterior'];
  if (type === 'madrasa') return ['madrasa-class', 'quran-study'];
  if (type === 'school') return ['school', 'classroom'];
  if (type === 'charity') return ['giving', 'food-distribution'];
  return [];
}

export const institutions: Institution[] = [...masjids, ...regionalMasjids, ...otherInstitutions].map((item, index) => {
  const isPublicType = ['masjid', 'madrasa', 'school', 'charity'].includes(item.type);
  const publicMasjidIndex = item.type === 'masjid' ? masjids.findIndex((masjid) => masjid.id === item.id) : -1;
  const shouldPublic = publicMasjidIndex >= 0 && publicMasjidIndex < 24 ||
    item.type === 'madrasa' ||
    item.type === 'school' ||
    item.type === 'charity';
  const baseLat = item.lat ?? 11.594;
  const baseLng = item.lng ?? 37.390;
  const mediaTags = institutionMediaTags(item.type);
  const photos = isPublicType && shouldPublic && mediaTags.length > 0
    ? [pickMedia(mediaTags, `${item.id}-cover`)?.id, pickMedia(mediaTags, `${item.id}-gallery-1`)?.id]
        .filter((mediaId): mediaId is string => Boolean(mediaId))
    : [];
  return {
    ...item,
    nameEn: item.nameEn ?? (item.type === 'masjid' && publicMasjidIndex >= 0
      ? publicMasjidNames[publicMasjidIndex % publicMasjidNames.length]
      : item.nameAm),
    publicVisible: isPublicType && shouldPublic,
    publicPhone: isPublicType && shouldPublic ? `+2519${String(10000000 + index).slice(-8)}` : undefined,
    jumuahTime: item.type === 'masjid' && shouldPublic ? '12:30' : undefined,
    eidPrayerNote: item.type === 'masjid' && shouldPublic ? 'Eid prayer times are announced before each Eid.' : undefined,
    amenities: isPublicType && shouldPublic ? ['ablution', 'parking', 'travelers', 'water'] : [],
    khutbahLanguages: isPublicType && shouldPublic ? ['Amharic', 'Arabic'] : [],
    publicDescriptionAm: isPublicType && shouldPublic ? `ይህ የ${item.nameAm} የህዝብ መግለጫ ነው።` : undefined,
    publicDescriptionEn: isPublicType && shouldPublic ? `Public information about ${item.nameEn ?? item.nameAm}.` : undefined,
    photos,
    lat: item.type === 'masjid' && publicMasjidIndex >= 0
      ? 11.594 + ((publicMasjidIndex % 8) - 4) * 0.004
      : baseLat,
    lng: item.type === 'masjid' && publicMasjidIndex >= 0
      ? 37.390 + ((publicMasjidIndex % 10) - 5) * 0.006
      : baseLng,
  };
});
