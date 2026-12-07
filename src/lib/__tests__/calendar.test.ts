import { describe, expect, it } from 'vitest';
import {
  ethiopianToGregorian,
  formatDate,
  gregorianToEthiopian,
  toHijri,
} from '@/lib/calendar';

function localDate(year: number, month: number, day: number) {
  return new Date(year, month - 1, day, 12);
}

describe('Ethiopian calendar conversion', () => {
  it('converts Ethiopian new year 2016 to 12 September 2023', () => {
    expect(gregorianToEthiopian(localDate(2023, 9, 12))).toEqual({
      year: 2016,
      month: 1,
      day: 1,
    });
  });

  it('converts the day before the new year to Pagume 6 of 2015', () => {
    expect(gregorianToEthiopian(localDate(2023, 9, 11))).toEqual({
      year: 2015,
      month: 13,
      day: 6,
    });
  });

  it('converts Pagume 6 back to 11 September 2023', () => {
    const date = ethiopianToGregorian(2015, 13, 6);
    expect([date.getFullYear(), date.getMonth() + 1, date.getDate()]).toEqual([2023, 9, 11]);
  });

  it('converts Ethiopian new year 2015 to 11 September 2022', () => {
    const date = ethiopianToGregorian(2015, 1, 1);
    expect([date.getFullYear(), date.getMonth() + 1, date.getDate()]).toEqual([2022, 9, 11]);
  });

  it('round-trips a regular date', () => {
    const original = localDate(2026, 12, 7);
    const ethiopian = gregorianToEthiopian(original);
    const roundTrip = ethiopianToGregorian(ethiopian.year, ethiopian.month, ethiopian.day);
    expect([
      roundTrip.getFullYear(),
      roundTrip.getMonth() + 1,
      roundTrip.getDate(),
    ]).toEqual([2026, 12, 7]);
  });

  it('formats dates with the correct localized month', () => {
    const date = localDate(2023, 9, 12);
    expect(formatDate(date, 'ethiopian', 'am')).toContain('መስከረም');
    expect(formatDate(date, 'ethiopian', 'en')).toContain('Meskerem');
    expect(formatDate(date, 'ethiopian', 'am')).toContain('2016');
  });

  it('returns a Hijri date for Gregorian input', () => {
    const hijri = toHijri(localDate(2026, 12, 7));
    expect(hijri.year).toBeGreaterThan(1440);
    expect(hijri.month).toBeGreaterThanOrEqual(1);
    expect(hijri.month).toBeLessThanOrEqual(12);
  });
});
