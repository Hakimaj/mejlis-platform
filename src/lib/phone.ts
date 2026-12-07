/**
 * Ethiopian mobile numbers are stored and sent as +2519XXXXXXXX / +2517XXXXXXXX.
 * Accepted input: 09XXXXXXXX, 07XXXXXXXX, +2519XXXXXXXX, 2519XXXXXXXX.
 */
export function normalizePhone(value: string): string | null {
  const cleaned = value.replace(/[\s\-().]/g, '');
  let digits = cleaned;

  if (digits.startsWith('+251')) digits = digits.slice(4);
  else if (digits.startsWith('251')) digits = digits.slice(3);
  else if (digits.startsWith('0')) digits = digits.slice(1);

  if (!/^[79]\d{8}$/.test(digits)) return null;
  return `+251${digits}`;
}

export function isValidEthiopianPhone(value: string): boolean {
  return normalizePhone(value) !== null;
}

export function formatPhone(value: string): string {
  const normalized = normalizePhone(value);
  if (!normalized) return value;
  const digits = normalized.slice(4);
  return `+251 ${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
}

/** e.g. +251 91* *** *80 */
export function maskPhone(value: string): string {
  const normalized = normalizePhone(value);
  if (!normalized) return '•••';
  const digits = normalized.slice(4);
  return `+251 ${digits.slice(0, 2)}* *** *${digits.slice(-2)}`;
}

export function maskEmail(value: string): string {
  const [local, domain] = value.split('@');
  if (!domain) return '•••';
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(local.length - 2, 2))}@${domain}`;
}
