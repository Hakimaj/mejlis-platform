import type { Announcement } from '@/types';
import { pickMedia } from '@/shared/media/catalog';
import type { MediaTag } from '@/shared/media/catalog';

const now = new Date();

function atOffset(days: number, hour = 9) {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

function announcement(
  input: Omit<Announcement, 'createdAt' | 'updatedAt' | 'attachments'> & {
    attachments?: Announcement['attachments'];
    createdOffset?: number;
  },
): Announcement {
  const { createdOffset = -2, attachments = [], ...fields } = input;
  const createdAt = atOffset(createdOffset, 8);
  const categoryTags: Record<Announcement['category'], MediaTag[]> = {
    program: ['education', 'quran-study'],
    ramadan: ['ramadan', 'iftar'],
    eid: ['eid'],
    hajj: ['hajj'],
    meeting: ['meeting'],
    campaign: ['mosque-construction', 'giving'],
    urgent: ['general'],
    general: ['general'],
  };
  return {
    ...fields,
    coverImage: fields.coverImage ?? pickMedia(categoryTags[fields.category], fields.id)?.id,
    attachments,
    createdAt,
    updatedAt: createdAt,
  };
}

export const announcements: Announcement[] = [
  announcement({
    id: 'ann-ramadan-fee',
    slug: 'ramadan-membership-fee-reminder',
    titleAm: 'የረመዳን የአባልነት ክፍያ ማሳሰቢያ',
    titleEn: 'Ramadan Membership Fee Reminder',
    bodyAm:
      'የተከበራችሁ የምክር ቤቱ አባላት፣ የዓመቱን የአባልነት ክፍያ በረመዳን ወር በሰላም እንድትከፍሉ በአክብሮት እናሳስባለን። ክፍያዎ የመስጊዶቻችንን እና የማህበረሰብ አገልግሎቶችን ይደግፋል።',
    bodyEn:
      'Members are kindly reminded to pay their annual membership fee during Ramadan. Your contribution supports masjid and community services.',
    category: 'ramadan',
    scopeLevel: 'region',
    publishAt: atOffset(-3),
    pinned: true,
    urgent: false,
    status: 'published',
    createdBy: 'u-super',
  }),
  announcement({
    id: 'ann-eid-prayer',
    slug: 'eid-prayer-arrangements',
    titleAm: 'የዒድ ሶላት ዝግጅት ማስታወቂያ',
    titleEn: 'Eid Prayer Arrangements',
    bodyAm:
      'የዒድ ሶላት በባሕር ዳር ስታዲየም ከጠዋቱ 2፡00 ሰዓት ይካሄዳል። ተሳታፊዎች የሶላት ምንጣፋቸውን ይዘው ቀድመው እንዲመጡ እንጠይቃለን።',
    bodyEn:
      'Eid prayer will be held at Bahir Dar Stadium at 8:00 AM. Worshippers are encouraged to bring a prayer mat and arrive early.',
    category: 'eid',
    scopeLevel: 'institution',
    zoneId: 'z-bahirdar',
    institutionId: 'inst-m-001',
    publishAt: atOffset(-4),
    pinned: false,
    urgent: false,
    status: 'published',
    createdBy: 'u-masjid',
    attachments: [
      { id: 'att-eid-map', name: 'የሶላት ቦታ ካርታ.pdf', url: '/mock/announcements/eid-map.pdf', mediaType: 'pdf' },
    ],
  }),
  announcement({
    id: 'ann-hajj-registration',
    slug: 'hajj-registration-2027',
    titleAm: 'የሐጅ ምዝገባ መመሪያ',
    titleEn: 'Hajj Registration Notice',
    bodyAm:
      'የሐጅ ጉዞ ምዝገባ ከዛሬ ጀምሮ በዞን ቢሮዎች ይካሄዳል። አመልካቾች የመታወቂያ እና የፓስፖርት ቅጂ ይዘው እንዲቀርቡ ይጠየቃሉ።',
    bodyEn:
      'Hajj travel registration is open at zone offices. Applicants should bring copies of their identification and passport.',
    category: 'hajj',
    scopeLevel: 'region',
    publishAt: atOffset(-5),
    pinned: false,
    urgent: false,
    status: 'published',
    createdBy: 'u-super',
  }),
  announcement({
    id: 'ann-zone-meeting',
    slug: 'bahir-dar-zone-community-meeting',
    titleAm: 'የባሕር ዳር ዞን የማህበረሰብ ስብሰባ',
    titleEn: 'Bahir Dar Zone Community Meeting',
    bodyAm:
      'የዞኑ የመስጊድ ኮሚቴዎች የሩብ ዓመቱን የስራ ሪፖርት ለመወያየት በባሕር ዳር ከተማ አዳራሽ ይገናኛሉ።',
    category: 'meeting',
    scopeLevel: 'zone',
    zoneId: 'z-bahirdar',
    publishAt: atOffset(-2),
    pinned: false,
    urgent: false,
    status: 'published',
    createdBy: 'u-zone',
    linkedEventId: 'evt-01',
  }),
  announcement({
    id: 'ann-building-campaign',
    slug: 'jamia-masjid-building-campaign',
    titleAm: 'የጃሚዓ መስጊድ ግንባታ ዘመቻ ተጀመረ',
    titleEn: 'Jamia Masjid Building Campaign Launched',
    bodyAm:
      'የጃሚዓ መስጊድ አዲስ የጸሎት አዳራሽ ግንባታ ዘመቻ ተጀምሯል። የዋቅፍ ልገሳዎ ለማህበረሰቡ የሚበቃ ሰፊ የሶላት ቦታ እንዲገነባ ያግዛል።',
    bodyEn:
      'The campaign to expand Jamia Masjid has begun. Your waqf contribution will help create a larger prayer space for the community.',
    category: 'campaign',
    scopeLevel: 'institution',
    zoneId: 'z-bahirdar',
    institutionId: 'inst-m-001',
    publishAt: atOffset(-1),
    pinned: true,
    urgent: false,
    status: 'published',
    createdBy: 'u-zone',
    linkedCampaignId: 'camp-14',
  }),
  announcement({
    id: 'ann-water-urgent',
    slug: 'urgent-water-service-interruption',
    titleAm: 'አስቸኳይ፡ የውሃ አገልግሎት መቋረጥ',
    titleEn: 'Urgent: Water Service Interruption',
    bodyAm:
      'በጃሚዓ መስጊድ አካባቢ የውሃ አገልግሎት በጥገና ምክንያት ለጊዜው ይቋረጣል። ማህበረሰቡ ውሃ በቅድሚያ እንዲያዘጋጅ እናሳስባለን።',
    bodyEn:
      'Water service near Jamia Masjid will be temporarily interrupted for maintenance. Please prepare water in advance.',
    category: 'urgent',
    scopeLevel: 'zone',
    zoneId: 'z-bahirdar',
    publishAt: atOffset(0, 7),
    expiresAt: atOffset(3),
    pinned: true,
    urgent: true,
    status: 'published',
    createdBy: 'u-zone',
  }),
  announcement({
    id: 'ann-madrasa-program',
    slug: 'weekend-madrasa-program',
    titleAm: 'የቅዳሜ የመድረሳ ትምህርት ፕሮግራም',
    titleEn: 'Weekend Madrasa Learning Programme',
    bodyAm:
      'በዚህ ቅዳሜ ለወጣቶች የቁርአን ንባብ እና የእስልምና ታሪክ ትምህርት በመስጊዱ መድረሳ ይካሄዳል።',
    category: 'program',
    scopeLevel: 'institution',
    zoneId: 'z-bahirdar',
    institutionId: 'inst-m-002',
    publishAt: atOffset(-6),
    pinned: false,
    urgent: false,
    status: 'published',
    createdBy: 'u-masjid',
  }),
  announcement({
    id: 'ann-youth-register',
    slug: 'youth-volunteer-registration',
    titleAm: 'የወጣቶች በጎ ፈቃደኛ ምዝገባ',
    titleEn: 'Youth Volunteer Registration',
    bodyAm:
      'በማህበረሰብ የንጽህና እና የድጋፍ ስራዎች መሳተፍ የሚፈልጉ ወጣቶች በአካባቢያቸው መስጊድ ኮሚቴ ይመዝገቡ።',
    category: 'program',
    scopeLevel: 'zone',
    zoneId: 'z-north-gondar',
    publishAt: atOffset(-7),
    pinned: false,
    urgent: false,
    status: 'published',
    createdBy: 'u-zone',
  }),
  announcement({
    id: 'ann-quran-competition',
    slug: 'regional-quran-recitation-competition',
    titleAm: 'የክልል የቁርአን ንባብ ውድድር',
    titleEn: 'Regional Quran Recitation Competition',
    bodyAm:
      'የክልሉ የቁርአን ንባብ ውድድር በሚቀጥለው ወር ይካሄዳል። የዕድሜ እና የምዝገባ መስፈርቶችን ከዞን ቢሮዎች ያግኙ።',
    category: 'program',
    scopeLevel: 'region',
    publishAt: atOffset(-8),
    pinned: false,
    urgent: false,
    status: 'published',
    createdBy: 'u-super',
  }),
  announcement({
    id: 'ann-orphan-support',
    slug: 'orphan-family-support-update',
    titleAm: 'የየቲሞች ቤተሰብ ድጋፍ ዝመና',
    titleEn: 'Orphan Family Support Update',
    bodyAm:
      'በዚህ ወር የየቲሞች ቤተሰብ ድጋፍ ፕሮግራም ለተመዘገቡ ቤተሰቦች የምግብ እህል አሰራጭቷል። ለለገሱ ሁሉ እናመሰግናለን።',
    category: 'general',
    scopeLevel: 'zone',
    zoneId: 'z-south-gondar',
    publishAt: atOffset(-9),
    pinned: false,
    urgent: false,
    status: 'published',
    createdBy: 'u-zone',
  }),
  announcement({
    id: 'ann-future-meeting',
    slug: 'future-annual-council-meeting',
    titleAm: 'የዓመታዊ ምክር ቤት ስብሰባ',
    titleEn: 'Annual Council Meeting',
    bodyAm: 'የዓመታዊ ምክር ቤት ስብሰባ በቀጣዩ ወር ይካሄዳል። ዝርዝር መረጃ በቅርቡ ይጋራል።',
    category: 'meeting',
    scopeLevel: 'region',
    publishAt: atOffset(8),
    pinned: false,
    urgent: false,
    status: 'scheduled',
    createdBy: 'u-super',
  }),
  announcement({
    id: 'ann-draft-health',
    slug: 'masjid-health-screening',
    titleAm: 'የመስጊድ የጤና ምርመራ ቀን',
    bodyAm: 'ለማህበረሰቡ ነፃ የጤና ምርመራ ቀን ለማዘጋጀት ዝግጅት እየተደረገ ነው።',
    category: 'program',
    scopeLevel: 'institution',
    zoneId: 'z-bahirdar',
    institutionId: 'inst-m-001',
    publishAt: atOffset(2),
    pinned: false,
    urgent: false,
    status: 'draft',
    createdBy: 'u-masjid',
  }),
  announcement({
    id: 'ann-pending-water',
    slug: 'masjid-water-project-request',
    titleAm: 'የመስጊድ የውሃ ፕሮጀክት ጥያቄ',
    bodyAm: 'የመስጊዱ ኮሚቴ የውሃ ታንክ ግንባታ ፕሮጀክት እንዲደገፍ ጥያቄ አቅርቧል።',
    category: 'program',
    scopeLevel: 'institution',
    zoneId: 'z-bahirdar',
    institutionId: 'inst-m-001',
    publishAt: atOffset(1),
    pinned: false,
    urgent: false,
    status: 'pending_approval',
    createdBy: 'u-masjid',
  }),
  announcement({
    id: 'ann-archived-flood',
    slug: 'flood-relief-distribution-completed',
    titleAm: 'የጎርፍ እርዳታ ስርጭት ተጠናቋል',
    titleEn: 'Flood Relief Distribution Completed',
    bodyAm:
      'በዋግ ኽምራ ዞን ለጎርፍ ተጎጂ ቤተሰቦች የተደረገው የእርዳታ ስርጭት ተጠናቋል።',
    category: 'general',
    scopeLevel: 'zone',
    zoneId: 'z-wag-hemra',
    publishAt: atOffset(-40),
    expiresAt: atOffset(-10),
    pinned: false,
    urgent: false,
    status: 'archived',
    createdBy: 'u-super',
    createdOffset: -40,
  }),
];
