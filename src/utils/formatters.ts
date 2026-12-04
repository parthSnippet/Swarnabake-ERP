import { differenceInCalendarDays, format, isValid, parseISO } from 'date-fns';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatINRCompact(amount: number): string {
  if (Math.abs(amount) >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (Math.abs(amount) >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return formatINR(amount);
}

export function formatNumberIN(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(value);
}

export function formatDateDDMMYYYY(isoDate?: string): string {
  if (!isoDate) return '—';
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return format(parsed, 'dd-MM-yyyy');
  } catch {
    return isoDate;
  }
}

export function formatDateTimeIN(isoDateTime?: string): string {
  if (!isoDateTime) return '—';
  try {
    const parsed = parseISO(isoDateTime);
    if (!isValid(parsed)) return isoDateTime;
    return format(parsed, 'dd-MM-yyyy hh:mm a');
  } catch {
    return isoDateTime;
  }
}

// Reference demo anchor date aligned with the current system session date (2026-12-04)
export const DEMO_TODAY_ISO = '2026-12-04';

export function getDaysToExpiry(expiryIso: string, referenceIso = DEMO_TODAY_ISO): number {
  const exp = parseISO(expiryIso);
  const ref = parseISO(referenceIso);
  if (!isValid(exp) || !isValid(ref)) return 0;
  return differenceInCalendarDays(exp, ref);
}

export type ExpiryBucket = 'Expired' | 'Today' | 'Within 7 Days' | 'Within 15 Days' | 'Within 30 Days' | 'Healthy (>30 Days)';

export function classifyExpiryBucket(expiryIso: string): ExpiryBucket {
  const days = getDaysToExpiry(expiryIso);
  if (days < 0) return 'Expired';
  if (days === 0) return 'Today';
  if (days <= 7) return 'Within 7 Days';
  if (days <= 15) return 'Within 15 Days';
  if (days <= 30) return 'Within 30 Days';
  return 'Healthy (>30 Days)';
}

export function exportRecordsToCsv(filename: string, rows: Record<string, string | number | boolean>[]): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? '').replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',')
    ),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
