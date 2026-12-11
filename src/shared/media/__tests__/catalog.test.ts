import { describe, expect, it } from 'vitest';
import type { MediaAsset } from '../catalog';
import { getMediaAsset, MEDIA_CATALOG, pickMedia } from '../catalog';
import { campaignMediaTags } from '@/shared/mocks/seed/finance';
import { institutionMediaTags } from '@/shared/mocks/seed/institutions';
import { campaigns } from '@/shared/mocks/seed/finance';
import { announcements } from '@/shared/mocks/seed/announcements';
import { events } from '@/shared/mocks/seed/events';
import { institutions } from '@/shared/mocks/seed/institutions';

const testAssets: MediaAsset[] = [
  {
    id: 'build-1',
    url: '',
    width: 1200,
    height: 800,
    alt: { am: 'የመስጊድ ግንባታ ናሙና ፎቶ', en: 'Mosque construction, sample photo' },
    tags: ['mosque-construction'],
    credit: { author: 'Test fixture', license: 'CC BY', licenseUrl: '', sourceUrl: '', isSample: true },
  },
  {
    id: 'build-2',
    url: '',
    width: 1200,
    height: 800,
    alt: { am: 'የመስጊድ ግንባታ ናሙና ፎቶ', en: 'Mosque construction, sample photo' },
    tags: ['mosque-construction'],
    credit: { author: 'Test fixture', license: 'CC BY', licenseUrl: '', sourceUrl: '', isSample: true },
  },
  {
    id: 'food-1',
    url: '',
    width: 1200,
    height: 800,
    alt: { am: 'የምግብ ድጋፍ ናሙና ፎቶ', en: 'Food support, sample photo' },
    tags: ['food-distribution'],
    credit: { author: 'Test fixture', license: 'CC BY', licenseUrl: '', sourceUrl: '', isSample: true },
  },
];

describe('media catalog selection', () => {
  it('selects deterministically for the same tags and entity seed', () => {
    expect(pickMedia(['mosque-construction'], 'campaign-a', testAssets)?.id)
      .toBe(pickMedia(['mosque-construction'], 'campaign-a', testAssets)?.id);
  });

  it('does not select food imagery for a mosque-building campaign', () => {
    expect(campaignMediaTags({
      titleAm: 'የመስጊድ ግንባታ',
      titleEn: 'Masjid construction',
      description: '',
      category: 'building',
      fundType: 'waqf',
      goalAmount: 1,
      raisedAmount: 0,
      startOffset: 0,
      endOffset: 1,
      status: 'active',
      zakatEligible: 'not_applicable',
    })).toEqual(['mosque-construction']);
    expect(pickMedia(['mosque-construction'], 'campaign-a', testAssets)?.tags).not.toContain('food-distribution');
  });

  it('keeps masjid seeds restricted to mosque exterior imagery', () => {
    expect(institutionMediaTags('masjid')).toEqual(['mosque-exterior']);
  });

  it.skipIf(MEDIA_CATALOG.length === 0)('assigns catalog-backed, credited media to public-facing seeds', () => {
    const assigned = [
      ...institutions.filter((item) => item.publicVisible).flatMap((item) => item.photos),
      ...campaigns.map((item) => item.coverImage),
      ...announcements.map((item) => item.coverImage),
      ...events.map((item) => item.coverImage),
    ].filter((id): id is string => Boolean(id));
    expect(assigned.length).toBeGreaterThan(0);
    for (const id of assigned) {
      const asset = getMediaAsset(id);
      expect(asset?.alt.am).toBeTruthy();
      expect(asset?.alt.en).toBeTruthy();
      expect(asset?.credit.author).toBeTruthy();
      expect(asset?.credit.license).toBeTruthy();
      expect(asset?.credit.licenseUrl).toBeTruthy();
      expect(asset?.credit.sourceUrl).toBeTruthy();
      expect(asset?.credit.isSample).toBe(true);
    }
    expect(institutions.filter((item) => item.publicVisible).every((item) => (item.photos?.length ?? 0) > 0)).toBe(true);
    expect(campaigns.every((item) => Boolean(item.coverImage))).toBe(true);
    expect(announcements.every((item) => Boolean(item.coverImage))).toBe(true);
    expect(events.every((item) => Boolean(item.coverImage))).toBe(true);
  });
});
