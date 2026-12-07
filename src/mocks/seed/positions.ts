import type { Position, PositionBody } from '@/types';
import { zones } from './geography';
import { masjids } from './institutions';
import {
  committeeMembers,
  executives,
  imams,
  scholars,
  shariaJudges,
  ulamaMembers,
  womenRepresentatives,
  youthRepresentatives,
} from './people';

let counter = 0;

function makePosition(
  personId: string,
  body: PositionBody,
  title: string,
  extra: Partial<Position> = {},
): Position {
  counter += 1;
  return {
    id: `pos-${String(counter).padStart(3, '0')}`,
    personId,
    body,
    title,
    isActive: true,
    termStart: '2022-09-11',
    ...extra,
  };
}

const EXECUTIVE_TITLES = [
  'ሰብሳቢ',
  'ምክትል ሰብሳቢ',
  'ዋና ጸሐፊ',
  'የፋይናንስ ኃላፊ',
  'የዳዕዋና ትምህርት ኃላፊ',
  'የመስጊድና ወቅፍ ኃላፊ',
  'የሕዝብ ግንኙነት ኃላፊ',
  'የሐጅና ዑምራ ኃላፊ',
  'የፈትዋና ምርምር ኃላፊ',
];

const ULAMA_TITLES = ['ሰብሳቢ', 'ምክትል ሰብሳቢ', 'ዋና ጸሐፊ', 'አባል', 'አባል'];

const positions: Position[] = [];

executives.forEach((person, index) => {
  positions.push(
    makePosition(person.id, 'zone_executive', EXECUTIVE_TITLES[index], {
      zoneId: 'z-bahirdar',
    }),
  );
});

ulamaMembers.forEach((person, index) => {
  const title =
    index === 0
      ? 'ሰብሳቢ'
      : index === 1
        ? 'ምክትል ሰብሳቢ'
        : index === 2
          ? 'ዋና ጸሐፊ'
          : index % 11 === 0
            ? 'የፈትዋ አባል'
            : ULAMA_TITLES[index % ULAMA_TITLES.length];
  positions.push(
    makePosition(person.id, 'ulama_council', title, {
      zoneId: zones[index % zones.length].id,
    }),
  );
});

youthRepresentatives.forEach((person, index) => {
  positions.push(
    makePosition(person.id, 'youth', index === 0 ? 'የወጣቶች ምክር ቤት ሰብሳቢ' : 'የወጣቶች ተወካይ', {
      zoneId: 'z-bahirdar',
    }),
  );
});

womenRepresentatives.forEach((person, index) => {
  positions.push(
    makePosition(person.id, 'women', index === 0 ? 'የሴቶች ምክር ቤት ሰብሳቢ' : 'የሴቶች ተወካይ', {
      zoneId: zones[index % zones.length].id,
    }),
  );
});

scholars.forEach((person, index) => {
  positions.push(
    makePosition(person.id, 'scholars', 'ምሁር', {
      zoneId: zones[index % zones.length].id,
    }),
  );
});

shariaJudges.forEach((person) => {
  positions.push(
    makePosition(person.id, 'sharia_court', 'የሸሪዓ ፍርድ ቤት ዳኛ', {
      zoneId: 'z-bahirdar',
    }),
  );
});

committeeMembers.forEach((person, index) => {
  const titles = ['ሰብሳቢ', 'ምክትል ሰብሳቢ', 'ጸሐፊ', 'አባል'];
  positions.push(
    makePosition(person.id, 'masjid_committee', titles[index % titles.length], {
      zoneId: 'z-bahirdar',
      institutionId: masjids[index].id,
    }),
  );
});

imams.forEach((person, index) => {
  positions.push(
    makePosition(person.id, 'masjid_committee', index % 2 === 0 ? 'ኢማም' : 'ኻቲብ', {
      zoneId: 'z-bahirdar',
      institutionId: masjids[index + 12].id,
    }),
  );
});

// One person can serve in more than one body; the person record itself is never duplicated.
positions.push(
  makePosition(youthRepresentatives[0].id, 'masjid_committee', 'አባል', {
    zoneId: 'z-bahirdar',
    institutionId: masjids[4].id,
  }),
);

export { positions };
