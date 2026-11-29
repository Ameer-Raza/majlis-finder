// Single source of truth for the app's display name. Every screen should
// import APP_NAME from here rather than hardcoding "Majlis Finder", so a
// rename later is a one-line change.
export const APP_NAME = 'Majlis Finder';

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
