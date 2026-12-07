/**
 * Normalizes Amharic homophone characters across all 7 orders:
 * - ሀ / ሐ / ኀ -> ሀ-series
 * - ሰ / ሠ -> ሰ-series
 * - አ / ዐ -> አ-series
 * - ጸ / ፀ -> ጸ-series
 */
const HOMOPHONE_GROUPS: Array<[string, string]> = [
  ['ሐሑሒሓሔሕሖ', 'ሀሁሂሃሄህሆ'],
  ['ኀኁኂኃኄኅኾ', 'ሀሁሂሃሄህሆ'],
  ['ሠሡሢሣሤሥሦ', 'ሰሱሲሳሴስሶ'],
  ['ዐዑዒዓዔዕዖ', 'አኡኢኣኤእኦ'],
  ['ፀፁፂፃፄፅፆ', 'ጸጹጺጻጼጽጾ'],
];

const CHAR_MAP = new Map<string, string>();
for (const [variants, canonical] of HOMOPHONE_GROUPS) {
  for (let i = 0; i < variants.length; i += 1) {
    CHAR_MAP.set(variants[i], canonical[i]);
  }
}

export function normalizeAmharic(input: string): string {
  const trimmed = input.trim().toLowerCase().replace(/\s+/g, ' ');
  let out = '';
  for (const ch of trimmed) {
    out += CHAR_MAP.get(ch) ?? ch;
  }
  return out;
}

export function amharicIncludes(haystack: string | undefined, needle: string): boolean {
  if (!haystack) return false;
  const normNeedle = normalizeAmharic(needle);
  if (!normNeedle) return true;
  return normalizeAmharic(haystack).includes(normNeedle);
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      dp[j] =
        a[i - 1] === b[j - 1]
          ? prev
          : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
}

export function similarityScore(a: string, b: string): number {
  const na = normalizeAmharic(a);
  const nb = normalizeAmharic(b);
  if (!na && !nb) return 1;
  const maxLen = Math.max(na.length, nb.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(na, nb) / maxLen;
}
