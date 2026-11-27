import { supabase } from './supabase';

const HIJRI_MONTH_NAMES = [
  "Muharram", "Safar", "Rabi' al-Awwal", "Rabi' al-Thani",
  'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', "Sha'ban",
  'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah',
];

/**
 * Converts a Gregorian date to the tabular (arithmetic) Islamic calendar.
 * This is the same well-known approximation used by most calendar apps as
 * a default — it can be off by a day versus local moon-sighting
 * announcements, which is exactly what admin overrides
 * (islamic_date_overrides table) exist to correct.
 */
export function gregorianToHijri(date: Date): { year: number; month: number; day: number } {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();

  // Gregorian date to Julian Day Number
  const a = Math.floor((14 - m) / 12);
  const gy = y + 4800 - a;
  const gm = m + 12 * a - 3;
  const jdn =
    d +
    Math.floor((153 * gm + 2) / 5) +
    365 * gy +
    Math.floor(gy / 4) -
    Math.floor(gy / 100) +
    Math.floor(gy / 400) -
    32045;

  // Julian Day Number to tabular Islamic calendar (Fourmilab algorithm)
  let jd = jdn - 1948440 + 10632;
  const n = Math.floor((jd - 1) / 10631);
  jd = jd - 10631 * n + 354;
  const j =
    Math.floor((10985 - jd) / 5316) * Math.floor((50 * jd) / 17719) +
    Math.floor(jd / 5670) * Math.floor((43 * jd) / 15238);
  jd =
    jd -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hijriMonth = Math.floor((24 * jd) / 709);
  const hijriDay = jd - Math.floor((709 * hijriMonth) / 24);
  const hijriYear = 30 * n + j - 30;

  return { year: hijriYear, month: hijriMonth, day: hijriDay };
}

export function formatHijri(h: { year: number; month: number; day: number }): string {
  const monthName = HIJRI_MONTH_NAMES[h.month - 1] ?? HIJRI_MONTH_NAMES[0];
  return `${h.day} ${monthName} ${h.year} AH`;
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns the Hijri date string to display for a given Gregorian date —
 * an admin override if one exists for that date, otherwise the
 * algorithmic calculation.
 */
export async function getDisplayHijriDate(date: Date): Promise<string> {
  const dateKey = toDateKey(date);

  const { data } = await supabase
    .from('islamic_date_overrides')
    .select('hijri_date_display')
    .eq('gregorian_date', dateKey)
    .maybeSingle();

  if (data?.hijri_date_display) return data.hijri_date_display;

  return formatHijri(gregorianToHijri(date));
}
