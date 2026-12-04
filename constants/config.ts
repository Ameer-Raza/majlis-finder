// Single source of truth for the app's display name. Every screen should
// import APP_NAME from here rather than hardcoding "Majlis Finder", so a
// rename later is a one-line change.
export const APP_NAME = 'Sirat-e-Mustaqeem';

export const SEED_ANJUMANS: string[] = [
  'Anjuman e Parwana-e-Shabbir',
  'Anjuman e Masoomeen',
  'Anjuman e Parwana-e-Qasim',
  'Anjuman e Asghari',
  'Anjuman e Hyderia',
  'Anjuman e Al Abbas',
  'Anjuman e Aon-o-Mohd',
  'Anjuman e Shahidae Ali Asghar',
  'Anjuman e Dashte Shohda',
  'Karwane e Aza',
  'Grohe Jafferi',
];

export const DAILY_SUBMISSION_LIMIT = 5;

export const DEFAULT_REMINDER_MINUTES = 30;
export const REMINDER_OPTIONS = [15, 30, 60];

export const GENDER_TYPES = ['mardani', 'zanani', 'both'] as const;
export type GenderType = (typeof GENDER_TYPES)[number];

export const REPORT_REASONS = [
  { value: 'incorrect_info', label: 'Incorrect information' },
  { value: 'wrong_date', label: 'Wrong date' },
  { value: 'wrong_time', label: 'Wrong time' },
  { value: 'wrong_location', label: 'Wrong location' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'duplicate', label: 'Duplicate' },
  { value: 'fake', label: 'Fake' },
  { value: 'other', label: 'Other' },
] as const;

// Only used to decide whether to *show* the "Review requests" button. The real
// access control is enforced in the database (see supabase/update-namaz.sql).
export const NAMAZ_ADMIN_EMAIL = 'sarkirmani7@gmail.com';

export const PRAYERS = [
  { key: 'fajr', label: 'Fajr' },
  { key: 'zohar', label: 'Zohar' },
  { key: 'asar', label: 'Asar' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isha', label: 'Isha' },
] as const;

// The kinds of event people can add. "majlis" is shown on the Majlis Finder
// page of Home; the rest are shown on the Others page.
export const EVENT_TYPES = [
  { value: 'majlis', label: 'Majlis' },
  { value: 'jashan', label: 'Jashan' },
  { value: 'nazar', label: 'Nazar' },
  { value: 'others', label: 'Others' },
] as const;

// How long before each namaz a followed masjid sends its daily reminder.
export const NAMAZ_REMINDER_MINUTES = 15;

// The GitHub repository the app checks for new versions (its latest Release
// holds the APK). The repository must be public for this check to work.
export const UPDATE_REPO = 'Ameer-Raza/majlis-finder';
