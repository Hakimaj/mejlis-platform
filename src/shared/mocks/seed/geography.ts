import type { City, SubCity, SubCityAlias, Zone } from '@/types';

export const zones: Zone[] = [
  { id: 'z-bahirdar', nameAm: 'ባሕር ዳር ከተማ አስተዳደር', nameEn: 'Bahir Dar City Administration' },
  { id: 'z-north-gondar', nameAm: 'ሰሜን ጎንደር', nameEn: 'North Gondar' },
  { id: 'z-south-gondar', nameAm: 'ደቡብ ጎንደር', nameEn: 'South Gondar' },
  { id: 'z-north-wollo', nameAm: 'ሰሜን ወሎ', nameEn: 'North Wollo' },
  { id: 'z-south-wollo', nameAm: 'ደቡብ ወሎ', nameEn: 'South Wollo' },
  { id: 'z-north-shewa', nameAm: 'ሰሜን ሸዋ', nameEn: 'North Shewa' },
  { id: 'z-east-gojjam', nameAm: 'ምስራቅ ጎጃም', nameEn: 'East Gojjam' },
  { id: 'z-west-gojjam', nameAm: 'ምዕራብ ጎጃም', nameEn: 'West Gojjam' },
  { id: 'z-awi', nameAm: 'አዊ ብሔረሰብ አስተዳደር', nameEn: 'Awi Nationality Administration' },
  { id: 'z-wag-hemra', nameAm: 'ዋግ ኽምራ', nameEn: 'Wag Hemra' },
];

export const cities: City[] = [
  { id: 'c-bahirdar', zoneId: 'z-bahirdar', nameAm: 'ባሕር ዳር', nameEn: 'Bahir Dar' },
  { id: 'c-gondar', zoneId: 'z-north-gondar', nameAm: 'ጎንደር', nameEn: 'Gondar' },
  { id: 'c-debre-tabor', zoneId: 'z-south-gondar', nameAm: 'ደብረ ታቦር', nameEn: 'Debre Tabor' },
  { id: 'c-woldiya', zoneId: 'z-north-wollo', nameAm: 'ወልድያ', nameEn: 'Woldiya' },
  { id: 'c-dessie', zoneId: 'z-south-wollo', nameAm: 'ደሴ', nameEn: 'Dessie' },
  { id: 'c-debre-birhan', zoneId: 'z-north-shewa', nameAm: 'ደብረ ብርሃን', nameEn: 'Debre Birhan' },
  { id: 'c-debre-markos', zoneId: 'z-east-gojjam', nameAm: 'ደብረ ማርቆስ', nameEn: 'Debre Markos' },
  { id: 'c-finote-selam', zoneId: 'z-west-gojjam', nameAm: 'ፍኖተ ሰላም', nameEn: 'Finote Selam' },
  { id: 'c-injibara', zoneId: 'z-awi', nameAm: 'ኢንጅባራ', nameEn: 'Injibara' },
  { id: 'c-sekota', zoneId: 'z-wag-hemra', nameAm: 'ሰቆጣ', nameEn: 'Sekota' },
];

const bahirDarSubCities: [string, string][] = [
  ['ፋሲሎ', 'Fasilo'],
  ['ጣና', 'Tana'],
  ['ዳ/ሚኒሊክ', 'Dagmawi Minilik'],
  ['ግሽ አባይ', 'Gish Abay'],
  ['በላይ ዘለቀ', 'Belay Zeleke'],
  ['አጼ ቴዎድሮስ', 'Atse Tewodros'],
  ['ዘጌ', 'Zege'],
  ['ጢስ አባይ', 'Tis Abay'],
  ['ዘንዘልማ', 'Zenzelma'],
  ['መሸንቲ', 'Meshenti'],
];

export const subCities: SubCity[] = bahirDarSubCities.map(([nameAm, nameEn], index) => ({
  id: `sc-${String(index + 1).padStart(2, '0')}`,
  cityId: 'c-bahirdar',
  nameAm,
  nameEn,
}));

export const subCityAliases: SubCityAlias[] = [
  { id: 'sca-01', subCityId: 'sc-03', alias: 'ዳ/ሚንለክ' },
  { id: 'sca-02', subCityId: 'sc-03', alias: 'ዳ/ሚኒሊክ' },
  { id: 'sca-03', subCityId: 'sc-03', alias: 'ዳ/ምኒሊክ' },
  { id: 'sca-04', subCityId: 'sc-03', alias: 'ዳግማዊ ሚኒሊክ' },
  { id: 'sca-05', subCityId: 'sc-01', alias: 'ፋሲል' },
  { id: 'sca-06', subCityId: 'sc-04', alias: 'ግሽአባይ' },
  { id: 'sca-07', subCityId: 'sc-06', alias: 'አፄ ቴዎድሮስ' },
];

export function getZone(zoneId: string) {
  return zones.find((zone) => zone.id === zoneId);
}

export function getSubCity(subCityId?: string) {
  return subCities.find((subCity) => subCity.id === subCityId);
}
