import { describe, expect, it } from 'vitest';
import { amharicIncludes, normalizeAmharic, similarityScore } from '@/lib/amharic';
import { computeInstitutionCompleteness } from '@/lib/completeness';

describe('Amharic homophone normalization', () => {
  it('normalizes ሀ/ሐ/ኀ, ሰ/ሠ, አ/ዐ, and ጸ/ፀ variants', () => {
    expect(normalizeAmharic('ሐሰን')).toBe(normalizeAmharic('ሀሰን'));
    expect(normalizeAmharic('ኀይሉ')).toBe(normalizeAmharic('ሀይሉ'));
    expect(normalizeAmharic('ሠላም')).toBe(normalizeAmharic('ሰላም'));
    expect(normalizeAmharic('ዐሊ')).toBe(normalizeAmharic('አሊ'));
    expect(normalizeAmharic('ፀሐይ')).toBe(normalizeAmharic('ጸሀይ'));
  });

  it('matches homophone-tolerant search queries', () => {
    expect(amharicIncludes('መስጊድ አል-ራሕማ', 'አል-ራህማ')).toBe(true);
    expect(amharicIncludes('መስጊድ ሠላም', 'ሰላም')).toBe(true);
  });

  it('computes high similarity for sub-city spelling variations', () => {
    expect(similarityScore('ዳ/ሚንለክ', 'ዳ/ሚኒሊክ')).toBeGreaterThan(0.6);
  });
});

describe('institution completeness', () => {
  it('calculates percentage and next hint', () => {
    const res = computeInstitutionCompleteness(
      {
        nameAm: 'መስጊድ አል-ኑር',
        zoneId: 'z-bahirdar',
        cityId: 'c-bahirdar',
      },
      0,
    );
    expect(res.percent).toBe(20);
    expect(res.nextHintKey).toBe('nameEn');
    expect(res.nextPercent).toBe(30);
  });
});
