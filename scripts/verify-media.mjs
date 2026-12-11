import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const catalogPath = new URL('../src/shared/media/catalog.ts', import.meta.url);
const source = await readFile(catalogPath, 'utf8');
const javascript = ts.transpile(source, { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 });
const catalogModule = await import(`data:text/javascript;base64,${Buffer.from(javascript).toString('base64')}`);
const assets = catalogModule.MEDIA_CATALOG;
const failures = [];
const allowedLicenses = new Set(['CC0', 'Public domain', 'CC BY', 'CC BY-SA', 'Unsplash License', 'Pexels License']);

function isHttpUrl(value) {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

for (const asset of assets) {
  const missing = [];
  if (!asset.id || !asset.url) missing.push('id/url');
  if (!asset.alt?.am || !asset.alt?.en) missing.push('Amharic/English alt');
  if (!asset.credit?.author || !asset.credit?.license || !isHttpUrl(asset.credit?.licenseUrl) || !isHttpUrl(asset.credit?.sourceUrl)) missing.push('credit/license/source');
  if (asset.credit?.license && !allowedLicenses.has(asset.credit.license)) missing.push('allowed license name');
  if (asset.credit?.isSample !== true) missing.push('credit.isSample');
  if (!Number.isFinite(asset.width) || asset.width < 800) missing.push('width >= 800');
  if (missing.length) {
    failures.push(`${asset.id || '(unnamed)'}: missing ${missing.join(', ')}`);
    continue;
  }

  try {
    const response = await fetch(asset.url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(15000) });
    const contentType = response.headers.get('content-type') ?? '';
    if (!response.ok) failures.push(`${asset.id}: HTTP ${response.status}`);
    if (!contentType.toLowerCase().startsWith('image/')) failures.push(`${asset.id}: non-image content type "${contentType}"`);
    await response.body?.cancel();
  } catch (error) {
    failures.push(`${asset.id}: fetch failed (${error instanceof Error ? error.message : String(error)})`);
  }
}

if (failures.length) {
  console.error(`Media check failed: ${failures.length} failure(s) across ${assets.length} asset(s).`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else if (assets.length === 0) {
  console.log('Media check: 0 failures; 0 assets catalogued. No external photos were verifiable in this environment.');
} else {
  console.log(`Media check passed: ${assets.length} asset(s), 0 failures.`);
}
