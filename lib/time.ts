/** Today's date in the phone's own time zone, as YYYY-MM-DD. */
export function localTodayIso(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** 'HH:MM[:SS]' -> '6:05 PM'. Returns '' for empty values. */
export function formatTime(t: string | null | undefined): string {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/** 'YYYY-MM-DD' -> '5 December 2026'. */
export function formatDateLong(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** 'HH:MM' from a time picker -> 'HH:MM:00' for the database, or null if empty. */
export function toDbTime(hhmm: string): string | null {
  return hhmm ? `${hhmm}:00` : null;
}

/** Any Date -> YYYY-MM-DD in the phone's own time zone (toISOString would shift the day in India). */
export function toLocalIso(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Today plus N days, as YYYY-MM-DD in the phone's time zone. */
export function localDateIsoPlusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalIso(d);
}
