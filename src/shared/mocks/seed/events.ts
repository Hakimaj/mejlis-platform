import type { Event, EventRegistration, PaymentStatus } from '@/types';

const NOW = new Date();

function isoAtDayOffset(days: number, hour = 9) {
  const date = new Date(NOW);
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

const eventSeeds: Array<Omit<Event, 'id' | 'registeredCount'>> = [
  {
    titleAm: 'የዞን ዑለማ ውይይት ጉባኤ',
    titleEn: 'Zone Ulama Consultation',
    type: 'conference',
    startDateTime: isoAtDayOffset(5, 9),
    endDateTime: isoAtDayOffset(5, 16),
    location: 'ባሕር ዳር ጃሚዓ መስጊድ አዳራሽ',
    isPaid: false,
    capacity: 150,
    status: 'published',
  },
  {
    titleAm: 'የወጣቶች የእስላማዊ እውቀት ውድድር',
    titleEn: 'Youth Islamic Knowledge Competition',
    type: 'competition',
    startDateTime: isoAtDayOffset(12, 8),
    endDateTime: isoAtDayOffset(12, 17),
    location: 'ፋሲሎ አንደኛ ደረጃ ትምህርት ቤት',
    isPaid: false,
    capacity: 200,
    status: 'published',
  },
  {
    titleAm: 'የዘካና የሳዳቃ አሰባሰብ ዘመቻ',
    titleEn: 'Zakat and Sadaqah Collection Drive',
    type: 'fundraising',
    startDateTime: isoAtDayOffset(21, 10),
    endDateTime: isoAtDayOffset(21, 15),
    location: 'ባሕር ዳር ከተማ መሀል አደባባይ',
    isPaid: false,
    status: 'published',
  },
  {
    titleAm: 'የሴቶች የሙያ ስልጠና መክፈቻ',
    titleEn: 'Women Skills Training Launch',
    type: 'training',
    startDateTime: isoAtDayOffset(33, 9),
    endDateTime: isoAtDayOffset(33, 13),
    location: 'የአማራ እስላማዊ በጎ አድራጎት ማዕከል',
    isPaid: true,
    price: 250,
    capacity: 80,
    status: 'published',
  },
  {
    titleAm: 'የመስጊድ ሰራተኞች ዓመታዊ ስብሰባ',
    titleEn: 'Annual Masjid Staff Meeting',
    type: 'meeting',
    startDateTime: isoAtDayOffset(48, 9),
    endDateTime: isoAtDayOffset(48, 14),
    location: 'ጣና ክፍለ ከተማ ጃሚዓ መስጊድ',
    isPaid: false,
    capacity: 120,
    status: 'published',
  },
  {
    titleAm: 'የቁርአን ትምህርት ማጠናቀቂያ ስነ-ስርዓት',
    titleEn: 'Quran Graduation Ceremony',
    type: 'ceremony',
    startDateTime: isoAtDayOffset(60, 9),
    endDateTime: isoAtDayOffset(60, 12),
    location: 'መድረሳ ኑር',
    isPaid: false,
    status: 'draft',
  },
  {
    titleAm: 'የረመዳን ኢፍጣር ዝግጅት',
    titleEn: 'Ramadan Iftar Gathering',
    type: 'religious',
    startDateTime: isoAtDayOffset(-20, 17),
    endDateTime: isoAtDayOffset(-20, 20),
    location: 'ዘጌ ክፍለ ከተማ',
    isPaid: false,
    status: 'completed',
  },
  {
    titleAm: 'የአደጋ ጊዜ የደም ልግስና',
    titleEn: 'Emergency Blood Drive',
    type: 'community',
    startDateTime: isoAtDayOffset(-45, 8),
    endDateTime: isoAtDayOffset(-45, 16),
    location: 'ባሕር ዳር ሪፈራል ሆስፒታል',
    isPaid: false,
    status: 'cancelled',
  },
];

export const events: Event[] = eventSeeds.map((seed, index) => ({
  ...seed,
  id: `evt-${String(index + 1).padStart(2, '0')}`,
  registeredCount: 14 + index * 11,
}));

const REGISTRATION_NAMES = [
  'አቶ አህመድ ሰሊም',
  'ወ/ሮ ኸዲጃ ዑመር',
  'አቶ ሙስጠፋ ናሲር',
  'ወ/ሮ ሀፍሳ አሊ',
  'አቶ ቢላል ሀሰን',
  'ወ/ሮ ሱማያ መሐመድ',
];

export const eventRegistrations: EventRegistration[] = events
  .filter((event) => event.status !== 'draft')
  .flatMap((event, eventIndex) => {
    const count = 8 + eventIndex * 2;
    return Array.from({ length: count }, (_, index) => {
      const paymentStatus: PaymentStatus = event.isPaid
        ? index % 4 === 0
          ? 'pending'
          : 'paid'
        : 'free';
      return {
        id: `reg-${event.id}-${index + 1}`,
        eventId: event.id,
        name: REGISTRATION_NAMES[(eventIndex + index) % REGISTRATION_NAMES.length],
        phone: `+2519${String(33000000 + eventIndex * 1000 + index * 97).slice(-8)}`,
        paymentStatus,
        registeredAt: isoAtDayOffset(-3 - index, 10),
      };
    });
  });
