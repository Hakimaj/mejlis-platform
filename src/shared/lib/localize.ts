export function formatKebele(value: string | undefined, locale: 'am' | 'en') {
  if (!value) return '';
  return locale === 'en' ? value.replace(/ቀበሌ/g, 'Kebele') : value;
}

export function localizedName(amharic: string, english: string | undefined, locale: 'am' | 'en') {
  return locale === 'en' ? english || amharic : amharic;
}
