export const SRI_LANKA_LOCALE = 'en-LK';
export const SRI_LANKA_TIME_ZONE = 'Asia/Colombo';
export const SRI_LANKA_CURRENCY = 'LKR';

const lkrFormatter = new Intl.NumberFormat(SRI_LANKA_LOCALE, {
  style: 'currency',
  currency: SRI_LANKA_CURRENCY,
  currencyDisplay: 'code',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatLKR(value: number | null | undefined): string {
  return lkrFormatter.format(Number.isFinite(Number(value)) ? Number(value) : 0);
}

export function formatSriLankaDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(SRI_LANKA_LOCALE, {
    day: '2-digit', month: '2-digit', year: 'numeric', timeZone: SRI_LANKA_TIME_ZONE,
  }).format(date);
}

export function formatSriLankaDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(SRI_LANKA_LOCALE, {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone: SRI_LANKA_TIME_ZONE,
  }).format(date);
}
