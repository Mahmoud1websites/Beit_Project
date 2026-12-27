/** Normalizes PostgreSQL DATE values to `YYYY-MM-DD` without a UTC day shift. */
export function toIsoDate(val: Date | string): string {
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

export function toIsoDateOrNull(val: Date | string | null): string | null {
  return val ? toIsoDate(val) : null;
}

export function toIsoTimestamp(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : String(val);
}

export function toIsoTimestampOrNull(val: Date | string | null): string | null {
  return val ? toIsoTimestamp(val) : null;
}

/** `2026-07-01` becomes `1 July 2026`. */
export function formatLongDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
