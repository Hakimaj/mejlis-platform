import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getMediaAsset } from '@/shared/media/catalog';
import type { MediaAsset } from '@/shared/media/catalog';

export type SmartImageKind =
  | 'mosque'
  | 'madrasa'
  | 'school'
  | 'charity'
  | 'campaign'
  | 'announcement';

interface SmartImageProps {
  src?: string;
  kind: SmartImageKind;
  alt?: string;
  className?: string;
  aspectRatio?: string;
  eager?: boolean;
  showCredit?: boolean;
  sizes?: string;
  fit?: 'cover' | 'contain';
}

const FALLBACKS: Record<SmartImageKind, string> = {
  mosque: '/media/fallbacks/mosque.svg',
  madrasa: '/media/fallbacks/madrasa.svg',
  school: '/media/fallbacks/school.svg',
  charity: '/media/fallbacks/charity.svg',
  campaign: '/media/fallbacks/campaign.svg',
  announcement: '/media/fallbacks/announcement.svg',
};

function imageAlt(kind: SmartImageKind, language: string) {
  const labels: Record<SmartImageKind, { am: string; en: string }> = {
    mosque: { am: 'የመስጊድ ምሳሌ ሥዕል', en: 'Mosque illustration' },
    madrasa: { am: 'የመድረሳ ምሳሌ ሥዕል', en: 'Madrasa illustration' },
    school: { am: 'የትምህርት ቤት ምሳሌ ሥዕል', en: 'School illustration' },
    charity: { am: 'የበጎ አድራጎት ምሳሌ ሥዕል', en: 'Charity illustration' },
    campaign: { am: 'የዘመቻ ምሳሌ ሥዕል', en: 'Campaign illustration' },
    announcement: { am: 'የማስታወቂያ ምሳሌ ሥዕል', en: 'Announcement illustration' },
  };
  return language === 'en' ? labels[kind].en : labels[kind].am;
}

export function SmartImage({
  src,
  kind,
  alt,
  className = '',
  aspectRatio = '3 / 2',
  eager = false,
  showCredit = false,
  sizes = '100vw',
  fit = 'cover',
}: SmartImageProps) {
  const { i18n } = useTranslation();
  const asset = getMediaAsset(src);
  const imageSrc = asset?.url ?? (src && !getMediaAsset(src) ? src : undefined);
  const [failedSource, setFailedSource] = useState<string>();
  const [loadedSource, setLoadedSource] = useState<string>();
  const failed = !imageSrc || failedSource === imageSrc;
  const loaded = loadedSource === imageSrc;
  const language = i18n.resolvedLanguage ?? i18n.language;
  const resolvedAlt = alt ?? (asset ? (language === 'en' ? asset.alt.en : asset.alt.am) : imageAlt(kind, language));

  const srcSet = asset?.srcset
    ? ([400, 800, 1200] as const).map((width) => `${asset.srcset?.(width)} ${width}w`).join(', ')
    : undefined;

  return (
    <figure className={`relative overflow-hidden bg-muted ${className}`} style={{ aspectRatio }}>
      {!failed && imageSrc ? (
        <img
          src={imageSrc}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={resolvedAlt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => imageSrc && setLoadedSource(imageSrc)}
          onError={() => imageSrc && setFailedSource(imageSrc)}
          className={`absolute inset-0 h-full w-full object-${fit} transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : (
        <img src={FALLBACKS[kind]} alt={resolvedAlt} className={`absolute inset-0 h-full w-full object-${fit}`} />
      )}
      {!failed && imageSrc && !loaded && <span className="absolute inset-0 animate-pulse bg-muted" aria-hidden="true" />}
      {showCredit && asset && <PhotoCredit asset={asset} />}
    </figure>
  );
}

function PhotoCredit({ asset }: { asset: MediaAsset }) {
  const { t } = useTranslation();
  return (
    <figcaption className="absolute inset-x-0 bottom-0 flex justify-end bg-black/55 px-2 py-1 text-[10px] text-white">
      <span>{t('media.photoLabel')} </span>
      <a href={asset.credit.sourceUrl} target="_blank" rel="noreferrer" className="underline">{asset.credit.author}</a>
      <span>, </span>
      <a href={asset.credit.licenseUrl} target="_blank" rel="noreferrer" className="underline">{asset.credit.license}</a>
      {asset.credit.isSample && <span>, {t('media.samplePhoto')}</span>}
    </figcaption>
  );
}
