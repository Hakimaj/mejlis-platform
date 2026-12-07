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
