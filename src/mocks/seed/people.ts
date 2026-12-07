import type { Person } from '@/types';

const MALE_FIRST_NAMES = [
  'አቡበከር',
  'ዑመር',
  'ዑስማን',
  'ዓሊ',
  'ሀሰን',
  'ሁሴን',
  'ኢብራሂም',
  'ዩሱፍ',
  'ሙስጠፋ',
  'አብዱላሂ',
  'አህመድ',
  'መሐመድ',
  'ሰሊም',
  'ራሺድ',
  'ካሪም',
  'ናሲር',
  'ጃማል',
  'ስለማን',
  'ቢላል',
  'አንዋር',
];

const FEMALE_FIRST_NAMES = [
  'ፋቲማ',
  'አይሻ',
  'ኸዲጃ',
  'ዘይነብ',
  'ሀፍሳ',
  'ሱማያ',
  'አሚና',
  'ማርያም',
  'ሰኒያ',
  'ነቢላ',
  'ሰላማ',
  'ራሂማ',
  'ሀሊማ',
  'ዘህራ',
  'ሹሩቅ',
];

const FATHER_NAMES = [
  'አህመድ',
  'መሐመድ',
  'አብዱላሂ',
  'ኢብራሂም',
  'ዑመር',
  'ዑስማን',
  'ዓሊ',
  'ሀሰን',
  'ሁሴን',
  'ዩሱፍ',
  'ሙስጠፋ',
  'ሰሊም',
  'ናሲር',
  'ራሺድ',
  'ጃማል',
  'ካሪም',
  'ስለማን',
];

const GRANDFATHER_NAMES = [
  'በረከት',
  'ተስፋዬ',
  'አለሙ',
  'ገብሬ',
  'ወልደ',
  'ሙላቱ',
  'ሀብተ',
  'አየለ',
  'ከበደ',
  'አማረ',
  'ደራርቱ',
  'ንጉሴ',
  'ታደሰ',
  'ዘውዱ',
  'ሰለሞን',
  'ፍቅሬ',
  'ጥላሁን',
];

function createPerson(index: number, female = false, extra: Partial<Person> = {}): Person {
  const first = female
    ? FEMALE_FIRST_NAMES[index % FEMALE_FIRST_NAMES.length]
    : MALE_FIRST_NAMES[index % MALE_FIRST_NAMES.length];
  const father = FATHER_NAMES[index % FATHER_NAMES.length];
  const grandfather = GRANDFATHER_NAMES[Math.floor(index / 17) % GRANDFATHER_NAMES.length];
  const phone =
    index % 23 === 0
      ? undefined
      : `+2519${String(11000000 + index * 7919).slice(-8)}`;
  return {
    id: `p-${String(index).padStart(3, '0')}`,
    fullName: `${first} ${father} ${grandfather}`,
    phone,
    email: index % 4 === 0 ? `person${index}@amhara-islamic.org` : undefined,
    isPublic: index % 3 !== 0,
    notes: index % 23 === 0 ? 'የስልክ ቁጥር አልተሞላም።' : undefined,
    ...extra,
  };
}

export const executives: Person[] = Array.from({ length: 9 }, (_, index) =>
  createPerson(index + 1, index === 5),
);

export const ulamaMembers: Person[] = Array.from({ length: 41 }, (_, index) =>
  createPerson(101 + index, index % 10 === 0),
);

export const youthRepresentatives: Person[] = Array.from({ length: 4 }, (_, index) =>
  createPerson(201 + index, index % 2 === 0),
);

export const womenRepresentatives: Person[] = Array.from({ length: 4 }, (_, index) =>
  createPerson(211 + index, true),
);

export const scholars: Person[] = Array.from({ length: 5 }, (_, index) =>
  createPerson(221 + index, index === 4),
);

export const shariaJudges: Person[] = Array.from({ length: 4 }, (_, index) =>
  createPerson(231 + index, index === 1),
);

export const committeeMembers: Person[] = Array.from({ length: 10 }, (_, index) =>
  createPerson(241 + index, index % 4 === 0),
);

export const imams: Person[] = Array.from({ length: 6 }, (_, index) =>
  createPerson(261 + index),
);

export const people: Person[] = [
  ...executives,
  ...ulamaMembers,
  ...youthRepresentatives,
  ...womenRepresentatives,
  ...scholars,
  ...shariaJudges,
  ...committeeMembers,
  ...imams,
];
