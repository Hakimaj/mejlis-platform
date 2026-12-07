import type { CalendarSystem } from '@/types';

const ETHIOPIAN_EPOCH_JDN = 1724221;

const ETHIOPIAN_MONTHS = {
  am: [
    'መስከረም',
    'ጥቅምት',
    'ኅዳር',
    'ታኅሣሥ',
    'ጥር',
    'የካቲት',
    'መጋቢት',
    'ሚያዝያ',
    'ግንቦት',
    'ሰኔ',
    'ሐምሌ',
    'ነሐሴ',
    'ጳጉሜ',
  ],
  en: [
    'Meskerem',
    'Tikimt',
    'Hidar',
    'Tahsas',
    'Tir',
    'Yekatit',
    'Megabit',
    'Miazia',
    'Ginbot',
    'Sene',
    'Hamle',
    'Nehase',
    'Pagume',
  ],
} as const;

const HIJRI_MONTHS = {
  am: [
    'መሐረም',
    'ሰፈር',
    'ረቢዑል አወል',
    'ረቢዑል ሳኒ',
    'ጁማዳ አወል',
    'ጁማዳ ሳኒ',
    'ረጀብ',
    'ሸዓባን',
    'ረመዳን',
    'ሸዋል',
    'ዙልቂዳ',
    'ዙልሂጃ',
  ],
  en: [
    'Muharram',
    'Safar',
    "Rabi' al-Awwal",
    "Rabi' al-Thani",
    'Jumada al-Awwal',
    'Jumada al-Thani',
    'Rajab',
    "Sha'ban",
    'Ramadan',
    'Shawwal',
    "Dhu al-Qi'dah",
    'Dhu al-Hijjah',
  ],
} as const;

export function gregorianToJDN(date: Date): number {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToGregorian(jdn: number): Date {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return new Date(year, month - 1, day, 12);
}

export interface EthiopianDate {
  year: number;
  month: number;
  day: number;
}

export function gregorianToEthiopian(value: Date | string): EthiopianDate {
  const date = value instanceof Date ? value : new Date(value);
  const diff = gregorianToJDN(date) - 1723856;
  const r = ((diff % 1461) + 1461) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  return {
    year: 4 * Math.floor(diff / 1461) + Math.floor(r / 365) - Math.floor(r / 1460),
    month: Math.floor(n / 30) + 1,
    day: (n % 30) + 1,
  };
}

export function ethiopianToGregorian(year: number, month: number, day: number): Date {
  const jdn =
    ETHIOPIAN_EPOCH_JDN + 365 * (year - 1) + Math.floor(year / 4) + 30 * (month - 1) + (day - 1);
  return jdnToGregorian(jdn);
}

export interface HijriDate {
  year: number;
  month: number;
  day: number;
}

export function toHijri(value: Date | string): HijriDate {
  const date = value instanceof Date ? value : new Date(value);
  const parts = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { year: get('year'), month: get('month'), day: get('day') };
}

export function formatDate(
  value: Date | string,
  calendar: CalendarSystem = 'ethiopian',
  locale: 'am' | 'en' = 'am',
  showEra = true,
): string {
  const date = value instanceof Date ? value : new Date(value);

  if (calendar === 'gregorian') {
    return new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  }

  if (calendar === 'ethiopian') {
    const { year, month, day } = gregorianToEthiopian(date);
    const monthName = ETHIOPIAN_MONTHS[locale][month - 1];
    return `${day} ${monthName} ${year}${showEra ? (locale === 'am' ? ' ዓ.ም' : ' EC') : ''}`;
  }

  const hijri = toHijri(date);
  const monthName = HIJRI_MONTHS[locale][hijri.month - 1];
  return `${hijri.day} ${monthName} ${hijri.year}${showEra ? (locale === 'am' ? ' ሂጅሪ' : ' AH') : ''}`;
}

export function formatWeekday(value: Date | string, locale: 'am' | 'en' = 'am'): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-GB', {
    weekday: 'long',
  }).format(date);
}

export function formatTime(value: Date | string, locale: 'am' | 'en' = 'am'): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function gregorianYearToEthiopian(year: number): number {
  return gregorianToEthiopian(new Date(year, 6, 1)).year;
}
