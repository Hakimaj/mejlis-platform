import { describe, expect, it } from 'vitest';
import type { Announcement } from '@/types';
import {
  createAnnouncementShareText,
  isAnnouncementVisible,
  isRamadanBannerVisible,
  toPublicAnnouncement,
} from '../announcements';
import { toHijri } from '../calendar';

const sample: Announcement = {
  id: 'private-id',
  slug: 'public-news',
  titleAm: 'ማስታወቂያ',
  titleEn: 'Notice',
  bodyAm: 'ይዘት',
  category: 'general',
  scopeLevel: 'region',
  attachments: [],
  publishAt: '2026-01-01T10:00:00.000Z',
  pinned: false,
  urgent: false,
  status: 'published',
  createdBy: 'internal-author-id',
  approvedBy: 'internal-approver-id',
  createdAt: '2026-01-01T09:00:00.000Z',
  updatedAt: '2026-01-01T09:00:00.000Z',
};

describe('announcement utilities', () => {
  it('only exposes published content after its schedule, and excludes expired items', () => {
    const now = new Date('2026-01-10T00:00:00.000Z');
    expect(isAnnouncementVisible({ status: 'draft', publishAt: '2026-01-01T00:00:00.000Z' }, now)).toBe(false);
    expect(isAnnouncementVisible({ status: 'scheduled', publishAt: '2026-01-11T00:00:00.000Z' }, now)).toBe(false);
    expect(isAnnouncementVisible({ status: 'scheduled', publishAt: '2026-01-09T00:00:00.000Z' }, now)).toBe(true);
    expect(isAnnouncementVisible({ status: 'published', publishAt: '2026-01-01T00:00:00.000Z', expiresAt: '2026-01-09T00:00:00.000Z' }, now)).toBe(false);
    expect(isAnnouncementVisible({ status: 'published', publishAt: '2026-01-01T00:00:00.000Z', expiresAt: '2026-01-09T00:00:00.000Z' }, now, true)).toBe(true);
  });

  it('never includes author or approval fields in the public announcement DTO', () => {
    const dto = toPublicAnnouncement(sample);
    expect(dto).not.toHaveProperty('createdBy');
    expect(dto).not.toHaveProperty('approvedBy');
    expect(dto).not.toHaveProperty('password');
    expect(dto).not.toHaveProperty('internal');
    expect(dto).toMatchObject({ slug: 'public-news', titleAm: 'ማስታወቂያ' });
  });

  it('shows the Ramadan banner only during Sha’ban and Ramadan in automatic mode', () => {
    const hijriMonthDate = (month: number) => {
      for (let year = 2026; year <= 2029; year += 1) {
        for (let day = 1; day <= 365; day += 1) {
          const date = new Date(Date.UTC(year, 0, day));
          if (toHijri(date).month === month) return date;
        }
      }
      throw new Error(`Could not find Hijri month ${month} in test range.`);
    };
    expect(isRamadanBannerVisible(hijriMonthDate(8))).toBe(true);
    expect(isRamadanBannerVisible(hijriMonthDate(9))).toBe(true);
    expect(isRamadanBannerVisible(hijriMonthDate(10))).toBe(false);
    expect(isRamadanBannerVisible(new Date(), 'on')).toBe(true);
    expect(isRamadanBannerVisible(new Date(), 'off')).toBe(false);
  });

  it('generates share text with both languages, summary, date, and public link', () => {
    const text = createAnnouncementShareText(
      { ...sample, bodyEn: 'A short English summary' },
      'https://example.test/announcements/public-news',
      () => '1 Jan 2026',
    );
    expect(text).toContain('ማስታወቂያ');
    expect(text).toContain('Notice');
    expect(text).toContain('A short English summary');
    expect(text).toContain('1 Jan 2026');
    expect(text).toContain('https://example.test/announcements/public-news');
  });
});
