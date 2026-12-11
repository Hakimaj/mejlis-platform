export type MediaTag =
  | 'mosque-exterior'
  | 'mosque-interior'
  | 'mosque-construction'
  | 'construction'
  | 'madrasa-class'
  | 'quran-study'
  | 'school'
  | 'classroom'
  | 'food-distribution'
  | 'iftar'
  | 'giving'
  | 'zakat'
  | 'education'
  | 'emergency'
  | 'relief'
  | 'ramadan'
  | 'eid'
  | 'hajj'
  | 'meeting'
  | 'general';

export interface MediaAsset {
  id: string;
  url: string;
  srcset?: (width: 400 | 800 | 1200) => string;
  width: number;
  height: number;
  alt: { am: string; en: string };
  tags: MediaTag[];
  credit: {
    author: string;
    license: string;
    licenseUrl: string;
    sourceUrl: string;
    isSample: true;
  };
}

export const MEDIA_CATALOG: readonly MediaAsset[] = [];

export function getMediaAsset(id?: string): MediaAsset | undefined {
  return id ? MEDIA_CATALOG.find((asset) => asset.id === id) : undefined;
}

function hashSeed(seed: string) {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function pickMedia(
  tags: readonly MediaTag[],
  seed: string,
  catalog: readonly MediaAsset[] = MEDIA_CATALOG,
): MediaAsset | undefined {
  const wanted = new Set(tags);
  const candidates = catalog.filter((asset) => asset.tags.some((tag) => wanted.has(tag)));
  if (candidates.length === 0) return undefined;
  return candidates[hashSeed(seed) % candidates.length];
}
