export type GenderType = 'mardani' | 'zanani' | 'both';
export type MajlisStatus = 'published' | 'hidden' | 'deleted';
export type ReportReason =
  | 'incorrect_info'
  | 'wrong_date'
  | 'wrong_time'
  | 'wrong_location'
  | 'cancelled'
  | 'duplicate'
  | 'fake'
  | 'other';

export interface Profile {
  id: string;
  email: string;
  phone_number: string | null;
  display_name: string | null;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Anjuman {
  id: string;
  name: string;
  is_seed: boolean;
  created_by: string | null;
  created_at: string;
}

export interface Majlis {
  id: string;
  share_id: string;
  title: string;
  gregorian_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM:SS
  end_time: string | null;
  gender_type: GenderType;
  zakir_name: string | null;
  location_name: string | null;
  address: string;
  area: string | null;
  maps_link: string | null;
  latitude: number | null;
  longitude: number | null;
  organiser_name: string | null;
  organiser_phone: string | null;
  youtube_url: string | null;
  poster_url: string | null;
  additional_info: string | null;
  submitted_by: string;
  status: MajlisStatus;
  created_at: string;
  updated_at: string;
  // populated via join when fetched
  anjumans?: Anjuman[];
}

export interface ScheduledMajlis {
  id: string;
  user_id: string;
  majlis_id: string;
  reminder_minutes_before: number;
  created_at: string;
  majlis?: Majlis;
}

export interface FollowedAnjuman {
  id: string;
  user_id: string;
  anjuman_id: string;
  created_at: string;
  anjuman?: Anjuman;
}

export interface Report {
  id: string;
  majlis_id: string;
  reported_by: string | null;
  reason: ReportReason;
  details: string | null;
  status: 'open' | 'resolved';
  created_at: string;
  majlis?: Majlis;
}

export interface MajlisFilters {
  date?: string;
  anjumanIds?: string[];
  gender?: GenderType;
  area?: string;
  liveOnly?: boolean;
  searchQuery?: string;
}
