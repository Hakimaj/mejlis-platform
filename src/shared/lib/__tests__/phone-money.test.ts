import { describe, expect, it } from 'vitest';
import { formatPhone, isValidEthiopianPhone, maskPhone, normalizePhone } from '@/lib/phone';
import { amountToAmharicWords, formatMoney, formatMoneyCompact } from '@/lib/money';

describe('Ethiopian phone utilities', () => {
  it('normalizes 09, 07, 251, and +251 numbers to +251 format', () => {
    expect(normalizePhone('0911234567')).toBe('+251911234567');
    expect(normalizePhone('0712345678')).toBe('+251712345678');
    expect(normalizePhone('251911234567')).toBe('+251911234567');
    expect(normalizePhone('+251 91 123 4567')).toBe('+251911234567');
  });

  it('rejects invalid phone numbers', () => {
    expect(isValidEthiopianPhone('0811234567')).toBe(false);
    expect(isValidEthiopianPhone('12345')).toBe(false);
  });

  it('formats and masks Ethiopian phone numbers', () => {
    expect(formatPhone('0911234567')).toBe('+251 91 123 4567');
    expect(maskPhone('0911234580')).toBe('+251 91* *** *80');
  });
});

describe('money formatting', () => {
  it('formats ETB amounts with two decimal places', () => {
    expect(formatMoney(125000)).toBe('ETB 125,000.00');
    expect(formatMoney(0)).toBe('ETB 0.00');
  });

  it('formats compact ETB amounts', () => {
    expect(formatMoneyCompact(1500000)).toContain('ETB');
  });

  it('converts ETB amounts to Amharic words for receipts', () => {
    expect(amountToAmharicWords(0)).toBe('ዜሮ ብር');
    expect(amountToAmharicWords(5000)).toBe('አምስት ሺህ ብር');
  });
});
