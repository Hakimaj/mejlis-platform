const decimalFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatMoney(amount: number, currency = 'ETB') {
  return `${currency} ${decimalFormatter.format(Number.isFinite(amount) ? amount : 0)}`;
}

export function formatMoneyCompact(amount: number, currency = 'ETB') {
  return `${currency} ${compactFormatter.format(Number.isFinite(amount) ? amount : 0)}`;
}

export function formatCount(value: number) {
  return new Intl.NumberFormat('en-US').format(value);
}

export function sumMoney(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

const AMHARIC_ONES = ['', 'አንድ', 'ሁለት', 'ሶስት', 'አራት', 'አምስት', 'ስድስት', 'ሰባት', 'ስምንት', 'ዘጠኝ'];
const AMHARIC_TENS = ['', 'አስር', 'ሃያ', 'ሰላሳ', 'አርባ', 'ሃምሳ', 'ስልሳ', 'ሰባ', 'ሰማንያ', 'ዘጠና'];

function threeDigitsToAmharic(n: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  if (hundreds > 0) parts.push(`${AMHARIC_ONES[hundreds]} መቶ`);
  if (rem > 0) {
    const tens = Math.floor(rem / 10);
    const ones = rem % 10;
    if (tens > 0) parts.push(AMHARIC_TENS[tens]);
    if (ones > 0) parts.push(AMHARIC_ONES[ones]);
  }
  return parts.join(' ');
}

export function amountToAmharicWords(amount: number): string {
  const whole = Math.floor(Math.max(0, amount));
  if (whole === 0) return 'ዜሮ ብር';
  const millions = Math.floor(whole / 1_000_000);
  const thousands = Math.floor((whole % 1_000_000) / 1000);
  const rest = whole % 1000;
  const parts: string[] = [];
  if (millions > 0) parts.push(`${threeDigitsToAmharic(millions)} ሚሊዮን`);
  if (thousands > 0) parts.push(`${threeDigitsToAmharic(thousands)} ሺህ`);
  if (rest > 0) parts.push(threeDigitsToAmharic(rest));
  return `${parts.join(' ')} ብር`;
}
