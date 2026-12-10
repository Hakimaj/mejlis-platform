import { toHijri } from '@/lib/calendar';
import type { Announcement, Campaign, Event, PublicAnnouncement } from '@/types';

export function isRamadanBannerVisible(date: Date, override: 'auto' | 'on' | 'off' = 'auto') {
  if (override === 'on') return true;
  if (override === 'off') return false;
  const month = toHijri(date).month;
  return month === 8 || month === 9;
}

export function isAnnouncementVisible(
  announcement: Pick<Announcement, 'status' | 'publishAt' | 'expiresAt'>,
  now: Date,
  archived = false,
) {
  const published =
    announcement.status === 'published' ||
    (announcement.status === 'scheduled' && new Date(announcement.publishAt) <= now);
  const expired = Boolean(announcement.expiresAt && new Date(announcement.expiresAt) < now);
  return archived
    ? announcement.status === 'archived' || (published && expired)
    : published && !expired;
}

export function toPublicAnnouncement(
  announcement: Announcement,
  relations: {
    zoneNameAm?: string;
    institutionNameAm?: string;
    event?: Event;
    campaign?: Campaign;
  } = {},
): PublicAnnouncement {
  const { event, campaign } = relations;
  return {
    id: announcement.id,
    slug: announcement.slug,
    titleAm: announcement.titleAm,
    titleEn: announcement.titleEn,
    bodyAm: announcement.bodyAm,
    bodyEn: announcement.bodyEn,
    category: announcement.category,
    scopeLevel: announcement.scopeLevel,
    zoneId: announcement.zoneId,
    institutionId: announcement.institutionId,
    coverImage: announcement.coverImage,
    attachments: announcement.attachments.map(({ id, name, url, mediaType }) => ({
      id,
      name,
      url,
      mediaType,
    })),
    publishAt: announcement.publishAt,
    expiresAt: announcement.expiresAt,
    pinned: announcement.pinned,
    urgent: announcement.urgent,
    linkedEventId: announcement.linkedEventId,
    linkedCampaignId: announcement.linkedCampaignId,
    status: announcement.status,
    createdAt: announcement.createdAt,
    updatedAt: announcement.updatedAt,
    zoneNameAm: relations.zoneNameAm,
    institutionNameAm: relations.institutionNameAm,
    linkedEvent:
      event && announcement.linkedEventId === event.id
        ? {
            id: event.id,
            titleAm: event.titleAm,
            titleEn: event.titleEn,
            startDateTime: event.startDateTime,
            location: event.location,
            lat: event.lat,
            lng: event.lng,
          }
        : undefined,
    linkedCampaign:
      campaign && announcement.linkedCampaignId === campaign.id
        ? {
            id: campaign.id,
            slug: campaign.slug,
            titleAm: campaign.titleAm,
            titleEn: campaign.titleEn,
            coverImage: campaign.coverImage,
            goalAmount: campaign.goalAmount,
            raisedAmount: campaign.raisedAmount,
            fundType: campaign.fundType,
          }
        : undefined,
  };
}

export function createAnnouncementShareText(
  announcement: Pick<Announcement, 'titleAm' | 'titleEn' | 'bodyAm' | 'bodyEn' | 'publishAt'>,
  publicUrl: string,
  dateFormatter: (value: string) => string = (value) => new Date(value).toLocaleDateString(),
) {
  const shortAm = announcement.bodyAm.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
  const titleEn = announcement.titleEn?.trim();
  const shortEn = announcement.bodyEn
    ?.replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180);
  return [
    announcement.titleAm,
    shortAm,
    `ቀን፡ ${dateFormatter(announcement.publishAt)}`,
    '',
    ...(titleEn ? [`${titleEn}`, ...(shortEn ? [shortEn] : [])] : []),
    publicUrl,
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}
