import type {
  Campaign,
  CampaignCategory,
  CampaignStatus,
  Donation,
  Expense,
  FundType,
  Gateway,
  ZakatEligibility,
} from '@/types';
import { pickMedia } from '@/shared/media/catalog';
import type { MediaTag } from '@/shared/media/catalog';

const NOW = new Date();

function isoAtDayOffset(days: number, hour = 10) {
  const date = new Date(NOW);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

interface CampaignSeed {
  slug?: string;
  featured?: boolean;
  titleAm: string;
  titleEn?: string;
  description: string;
  category: CampaignCategory;
  fundType: FundType;
  goalAmount: number;
  raisedAmount: number;
  startOffset: number;
  endOffset: number;
  status: CampaignStatus;
  zakatEligible: ZakatEligibility;
  institutionId?: string;
  zoneId?: string;
}

const campaignSeeds: CampaignSeed[] = [
  {
    titleAm: 'የጃሚዓ መስጊድ አዲስ ህንፃ ግንባታ',
    titleEn: 'New Jamia Masjid Building',
    description: 'የባሕር ዳር ጃሚዓ መስጊድ አዲስ የጸሎት አዳራሽና የወደዚ ቦታ ግንባታ።',
    category: 'building',
    fundType: 'waqf',
    goalAmount: 2500000,
    raisedAmount: 1780000,
    startOffset: -95,
    endOffset: 120,
    status: 'active',
    zakatEligible: 'not_applicable',
    institutionId: 'inst-m-001',
    zoneId: 'z-bahirdar',
  },
  {
    titleAm: 'የየቲሞች ምግብ ፕሮግራም',
    titleEn: 'Orphan Feeding Programme',
    description: 'ለ400 የቲሞችና ተጠባባቂ የሌላቸው ህጻናት ወርሃዊ የምግብ ድጋፍ።',
    category: 'feeding',
    fundType: 'sadaqah',
    goalAmount: 800000,
    raisedAmount: 640000,
    startOffset: -60,
    endOffset: 90,
    status: 'active',
    zakatEligible: 'not_applicable',
    institutionId: 'inst-o-015',
    zoneId: 'z-bahirdar',
  },
  {
    titleAm: 'የዘካ የምግብ ድጋፍ',
    titleEn: 'Zakat Food Support',
    description: 'ለተጠቂ ቤተሰቦች የዘካ ገንዘብ በምግብ ድጋፍ መልክ ማድረስ።',
    category: 'zakat',
    fundType: 'zakat',
    goalAmount: 1200000,
    raisedAmount: 430000,
    startOffset: -35,
    endOffset: 75,
    status: 'active',
    zakatEligible: 'approved',
    institutionId: 'inst-o-019',
    zoneId: 'z-bahirdar',
  },
  {
    titleAm: 'የመድረሳ ትምህርት እቃዎች',
    titleEn: 'Madrasa Learning Materials',
    description: 'ለ600 የመድረሳ ተማሪዎች የቁርአን፣ የመጽሐፍና የጽሕፈት እቃዎች።',
    category: 'education',
    fundType: 'sadaqah',
    goalAmount: 350000,
    raisedAmount: 210000,
    startOffset: -20,
    endOffset: 60,
    status: 'active',
    zakatEligible: 'not_applicable',
    institutionId: 'inst-o-001',
    zoneId: 'z-bahirdar',
  },
  {
    titleAm: 'የጎርፍ አደጋ የአስቸኳይ ጊዜ ድጋፍ',
    titleEn: 'Flood Emergency Relief',
    description: 'በሰሜን ጎንደር በጎርፍ ለተጎዱ ቤተሰቦች የአስቸኳይ ጊዜ ድጋፍ።',
    category: 'emergency',
    fundType: 'emergency',
    goalAmount: 1500000,
    raisedAmount: 1120000,
    startOffset: -15,
    endOffset: 30,
    status: 'active',
    zakatEligible: 'not_applicable',
    zoneId: 'z-north-gondar',
  },
  {
    titleAm: 'የሰሜን ጎንደር መስጊድ ግንባታ',
    titleEn: 'North Gondar Masjid Construction',
    description: 'በጎንደር ከተማ አዲስ መስጊድ ግንባታ ለማከናወን የተጀመረ ዘመቻ።',
    category: 'building',
    fundType: 'waqf',
    goalAmount: 3000000,
    raisedAmount: 980000,
    startOffset: -120,
    endOffset: 240,
    status: 'pending_approval',
    zakatEligible: 'not_applicable',
    institutionId: 'inst-m-r1',
    zoneId: 'z-north-gondar',
  },
  {
    titleAm: 'የዘካ ቤት ድጋፍ',
    titleEn: 'Zakat Housing Support',
    description: 'ለተጠቂ ቤተሰቦች የመኖሪያ ቤት ጥገና የዘካ ድጋፍ።',
    category: 'zakat',
    fundType: 'zakat',
    goalAmount: 900000,
    raisedAmount: 0,
    startOffset: 5,
    endOffset: 120,
    status: 'pending_approval',
    zakatEligible: 'pending_review',
    zoneId: 'z-bahirdar',
  },
  {
    titleAm: 'የመስጊድ ማስፋፊያ',
    titleEn: 'Masjid Expansion',
    description: 'የአል-ኑር መስጊድ የጸሎት አዳራሽ ማስፋፊያ።',
    category: 'building',
    fundType: 'waqf',
    goalAmount: 600000,
    raisedAmount: 600000,
    startOffset: -220,
    endOffset: -10,
    status: 'completed',
    zakatEligible: 'not_applicable',
    institutionId: 'inst-m-002',
    zoneId: 'z-bahirdar',
  },
  {
    titleAm: 'የሴቶች የሙያ ስልጠና ፕሮግራም',
    titleEn: 'Women Skills Training',
    description: 'ለ120 ሴቶች የልብስ ስፌትና የእጅ ስራ ስልጠና።',
    category: 'education',
    fundType: 'waqf',
    goalAmount: 250000,
    raisedAmount: 90000,
    startOffset: -90,
    endOffset: 45,
    status: 'paused',
    zakatEligible: 'not_applicable',
    zoneId: 'z-bahirdar',
  },
  {
    titleAm: 'የረመዳን ኢፍጣር ፕሮግራም',
    titleEn: 'Ramadan Iftar Programme',
    description: 'በረመዳን ወር ለሚጾሙ ሰዎች የኢፍጣር ምግብ ማዘጋጀት።',
    category: 'feeding',
    fundType: 'zakat',
    goalAmount: 700000,
    raisedAmount: 315000,
    startOffset: -40,
    endOffset: 50,
    status: 'active',
    zakatEligible: 'approved',
    institutionId: 'inst-m-011',
    zoneId: 'z-bahirdar',
  },
  {
    titleAm: 'የህንፃ ግንባታ ዝግጅት',
    titleEn: 'Building Preparation',
    description: 'የመድረሳ አዲስ ክፍል ግንባታ ቅድመ ዝግጅት።',
    category: 'building',
    fundType: 'waqf',
    goalAmount: 500000,
    raisedAmount: 0,
    startOffset: 15,
    endOffset: 150,
    status: 'draft',
    zakatEligible: 'not_applicable',
    zoneId: 'z-bahirdar',
  },
  {
    titleAm: 'የመኪና ግዥ ዘመቻ',
    titleEn: 'Vehicle Purchase Campaign',
    description: 'ለዞን ዳዕዋ ስራ የሚያገለግል ተሽከርካሪ ግዥ።',
    category: 'building',
    fundType: 'waqf',
    goalAmount: 1800000,
    raisedAmount: 120000,
    startOffset: -180,
    endOffset: -30,
    status: 'rejected',
    zakatEligible: 'not_applicable',
    zoneId: 'z-bahirdar',
  },
  {
    slug: 'jamia-masjid-expansion',
    featured: true,
    titleAm: 'የጃሚዓ መስጊድ ማስፋፊያ',
    titleEn: 'Jamia Masjid Expansion',
    description: 'ለጃሚዓ መስጊድ የጸሎት አዳራሽ ማስፋፊያ የሚደረግ የዋቅፍ ድጋፍ።',
    category: 'building',
    fundType: 'waqf',
    goalAmount: 3200000,
    raisedAmount: 1840000,
    startOffset: -25,
    endOffset: 80,
    status: 'active',
    zakatEligible: 'not_applicable',
    institutionId: 'inst-m-001',
    zoneId: 'z-bahirdar',
  },
  {
    slug: 'ramadan-food-support',
    featured: true,
    titleAm: 'የረመዳን የምግብ ድጋፍ',
    titleEn: 'Ramadan Food Support',
    description: 'በረመዳን ወር ለተቸገሩ ቤተሰቦች የምግብ ድጋፍ።',
    category: 'zakat',
    fundType: 'zakat',
    goalAmount: 1500000,
    raisedAmount: 510000,
    startOffset: -10,
    endOffset: 45,
    status: 'active',
    zakatEligible: 'approved',
    zoneId: 'z-bahirdar',
  },
  {
    slug: 'madrasa-learning-materials',
    featured: true,
    titleAm: 'የመድረሳ የትምህርት እቃዎች',
    titleEn: 'Madrasa Learning Materials',
    description: 'ለዞኑ መድረሳዎች የቁርአን እና የትምህርት መሳሪያዎች ማቅረብ።',
    category: 'education',
    fundType: 'sadaqah',
    goalAmount: 650000,
    raisedAmount: 278000,
    startOffset: -18,
    endOffset: 55,
    status: 'active',
    zakatEligible: 'not_applicable',
    zoneId: 'z-bahirdar',
  },
];

export function campaignMediaTags(seed: CampaignSeed): MediaTag[] {
  if (seed.category === 'building') {
    const masjidProject = seed.titleAm.includes('መስጊድ') || seed.titleEn?.toLowerCase().includes('masjid');
    return masjidProject ? ['mosque-construction'] : ['construction', 'education', 'classroom'];
  }
  if (seed.category === 'feeding') {
    return seed.titleAm.includes('ረመዳን') || seed.titleEn?.toLowerCase().includes('ramadan')
      ? ['iftar', 'food-distribution']
      : ['food-distribution'];
  }
  if (seed.category === 'zakat') return ['zakat', 'giving', 'food-distribution'];
  if (seed.category === 'education') return ['education', 'madrasa-class', 'quran-study', 'classroom'];
  if (seed.category === 'emergency') return ['emergency', 'relief'];
  return ['giving'];
}

export const campaigns: Campaign[] = campaignSeeds.map((seed, index) => {
  const id = `camp-${String(index + 1).padStart(2, '0')}`;
  return {
    id,
    slug: seed.slug,
    featured: seed.featured,
    titleAm: seed.titleAm,
    titleEn: seed.titleEn,
    description: seed.description,
    category: seed.category,
    fundType: seed.fundType,
    goalAmount: seed.goalAmount,
    raisedAmount: seed.raisedAmount,
    startDate: isoAtDayOffset(seed.startOffset),
    endDate: isoAtDayOffset(seed.endOffset),
    institutionId: seed.institutionId,
    zoneId: seed.zoneId,
    status: seed.status,
    zakatEligible: seed.zakatEligible,
    coverImage: pickMedia(campaignMediaTags(seed), id)?.id,
  };
});

const DONOR_NAMES = [
  'አቶ መሐመድ አሊ',
  'ወ/ሮ ፋቲማ ዑመር',
  'ሼክ ኢብራሂም ሀሰን',
  'አቶ ዩሱፍ ካሪም',
  'ወ/ሮ አይሻ ናሲር',
  'አቶ ሰሊም ጃማል',
  'ወ/ሮ ዘይነብ ሙስጠፋ',
];

const GATEWAYS: Gateway[] = ['telebirr', 'chapa', 'arifpay', 'santimpay', 'cash', 'bank'];

const fundableCampaigns = campaigns.filter((campaign) =>
  ['camp-01', 'camp-02', 'camp-03', 'camp-04', 'camp-05', 'camp-07', 'camp-08', 'camp-10', 'camp-12'].includes(
    campaign.id,
  ),
);

export const donations: Donation[] = Array.from({ length: 72 }, (_, index) => {
  const campaign = fundableCampaigns[index % fundableCampaigns.length];
  const status =
    index % 17 === 0 ? 'failed' : index % 11 === 0 ? 'pending' : index % 29 === 0 ? 'refunded' : 'success';
  return {
    id: `don-${String(index + 1).padStart(3, '0')}`,
    campaignId: campaign.id,
    amount: 500 + ((index * 1733) % 48000),
    currency: 'ETB',
    gateway: GATEWAYS[index % GATEWAYS.length],
    txRef: `TX${String(920000 + index * 37)}`,
    status,
    donorName: index % 7 === 0 ? undefined : DONOR_NAMES[index % DONOR_NAMES.length],
    donorPhone: index % 5 === 0 ? undefined : `+2519${String(22000000 + index * 6151).slice(-8)}`,
    isAnonymous: index % 7 === 0,
    createdAt: isoAtDayOffset(-((index * 3) % 170), 8 + (index % 10)),
  };
});

export const expenses: Expense[] = Array.from({ length: 18 }, (_, index) => {
  const campaign = campaigns[index % 10];
  return {
    id: `exp-${String(index + 1).padStart(3, '0')}`,
    campaignId: campaign.id,
    amount: 15000 + ((index * 4871) % 95000),
    description:
      index % 3 === 0
        ? 'የግንባታ ቁሳቁስ ግዥ'
        : index % 3 === 1
          ? 'የምግብ እቃዎች ግዥ'
          : 'የትራንስፖርትና ማመላለሻ ወጪ',
    category: index % 3 === 0 ? 'construction' : index % 3 === 1 ? 'food' : 'transport',
    receiptUrl: index % 4 === 0 ? undefined : `/mock/receipts/exp-${index + 1}.pdf`,
    approvedBy: index % 5 === 0 ? undefined : 'u-super',
    date: isoAtDayOffset(-((index * 7) % 160), 11),
  };
});
