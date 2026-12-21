export const indiaTime = (value: string, language: 'en' | 'mr' = 'en') => new Intl.DateTimeFormat(language === 'mr' ? 'mr-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(value)) + ' IST';

// Calculate paise using integer arithmetic; the backend remains authoritative.
export function reservationTotal(quantity: string, price: string, unit: string): string | null {
  if (!/^\d{1,9}(?:\.\d{1,3})?$/.test(quantity) || !/^\d{1,9}(?:\.\d{1,2})?$/.test(price)) return null;
  const [whole, fraction = ''] = quantity.split('.');
  if (unit === 'PIECE' && /[1-9]/.test(fraction)) return null;
  const [rupees, paise = ''] = price.split('.');
  const milli = BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, '0'));
  const unitPaise = BigInt(rupees) * 100n + BigInt(paise.padEnd(2, '0'));
  const totalPaise = (milli * unitPaise + 500n) / 1000n;
  if (milli === 0n || totalPaise === 0n) return null;
  return `${totalPaise / 100n}.${(totalPaise % 100n).toString().padStart(2, '0')}`;
}
