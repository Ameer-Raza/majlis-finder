import { supabase } from '../supabase';
import { Majlis, MajlisFilters, GenderType, EventType } from '../../types/database';
import { localTodayIso, localDateIsoPlusDays } from '../time';

const SELECT_WITH_ANJUMANS = `*, majlis_anjumans ( anjuman:anjumans (*) )`;

function flattenAnjumans(row: any): Majlis {
  const anjumans = (row.majlis_anjumans ?? []).map((j: any) => j.anjuman).filter(Boolean);
  const { majlis_anjumans, ...rest } = row;
  return { ...rest, anjumans };
}

export interface NewMajlisInput {
  event_type: EventType;
  title: string;
  gregorian_date: string;
  start_time: string;
  end_time?: string | null;
  gender_type: GenderType;
  zakir_name?: string;
  location_name?: string;
  address: string;
  area?: string;
  maps_link?: string;
  latitude?: number | null;
  longitude?: number | null;
  organiser_name?: string;
  organiser_phone?: string;
  youtube_url?: string;
  poster_url?: string | null;
  additional_info?: string;
  submitted_by: string;
  anjuman_ids: string[];
}

export async function createMajlis(input: NewMajlisInput): Promise<Majlis> {
  const { anjuman_ids, ...majlisFields } = input;

  const { data: majlis, error } = await supabase
    .from('majalis')
    .insert(majlisFields)
    .select()
    .single();

  if (error) {
    if (error.message.includes('DAILY_SUBMISSION_LIMIT_REACHED')) {
      throw new Error("You've reached today's limit of 5 Majlis submissions. Try again tomorrow.");
    }
    throw error;
  }

  if (anjuman_ids.length > 0) {
    const rows = anjuman_ids.map((anjuman_id) => ({ majlis_id: majlis.id, anjuman_id }));
    const { error: joinError } = await supabase.from('majlis_anjumans').insert(rows);
    if (joinError) throw joinError;
  }

  return majlis as Majlis;
}

export async function updateMajlis(
  id: string,
  input: Partial<NewMajlisInput> & { anjuman_ids?: string[] }
): Promise<void> {
  const { anjuman_ids, ...fields } = input;

  if (Object.keys(fields).length > 0) {
    const { error } = await supabase.from('majalis').update(fields).eq('id', id);
    if (error) throw error;
  }

  if (anjuman_ids) {
    await supabase.from('majlis_anjumans').delete().eq('majlis_id', id);
    if (anjuman_ids.length > 0) {
      const rows = anjuman_ids.map((anjuman_id) => ({ majlis_id: id, anjuman_id }));
      const { error } = await supabase.from('majlis_anjumans').insert(rows);
      if (error) throw error;
    }
  }
}

export async function deleteMajlis(id: string): Promise<void> {
  const { error } = await supabase.from('majalis').delete().eq('id', id);
  if (error) throw error;
}

export async function getMajlisById(id: string): Promise<Majlis | null> {
  const { data, error } = await supabase
    .from('majalis')
    .select(SELECT_WITH_ANJUMANS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data ? flattenAnjumans(data) : null;
}

export async function getMajlisByShareId(shareId: string): Promise<Majlis | null> {
  const { data, error } = await supabase
    .from('majalis')
    .select(SELECT_WITH_ANJUMANS)
    .eq('share_id', shareId)
    .maybeSingle();
  if (error) throw error;
  return data ? flattenAnjumans(data) : null;
}

export async function getMajalisForDate(date: string): Promise<Majlis[]> {
  const { data, error } = await supabase
    .from('majalis')
    .select(SELECT_WITH_ANJUMANS)
    .eq('gregorian_date', date)
    .eq('status', 'published')
    .order('start_time');
  if (error) throw error;
  return (data ?? []).map(flattenAnjumans);
}

/** Published events in the next N days (not including today), soonest first. */
export async function getUpcomingMajalis(days: number): Promise<Majlis[]> {
  const { data, error } = await supabase
    .from('majalis')
    .select(SELECT_WITH_ANJUMANS)
    .eq('status', 'published')
    .gt('gregorian_date', localTodayIso())
    .lte('gregorian_date', localDateIsoPlusDays(days))
    .order('gregorian_date')
    .order('start_time');
  if (error) throw error;
  return (data ?? []).map(flattenAnjumans);
}

export async function getDatesWithMajalis(startDate: string, endDate: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('majalis')
    .select('gregorian_date')
    .eq('status', 'published')
    .gte('gregorian_date', startDate)
    .lte('gregorian_date', endDate);
  if (error) throw error;
  return Array.from(new Set((data ?? []).map((r) => r.gregorian_date)));
}

export async function searchMajalis(query: string): Promise<Majlis[]> {
  const q = query.trim();
  // A 5-digit search also matches a Majlis ID exactly.
  const idClause = /^\d{5}$/.test(q) ? `,majlis_code.eq.${q}` : '';
  const { data, error } = await supabase
    .from('majalis')
    .select(SELECT_WITH_ANJUMANS)
    .eq('status', 'published')
    .or(
      `title.ilike.%${q}%,zakir_name.ilike.%${q}%,location_name.ilike.%${q}%,area.ilike.%${q}%,organiser_name.ilike.%${q}%${idClause}`
    )
    .order('gregorian_date', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []).map(flattenAnjumans);
}

/** Apply client-composed filters on top of a date's Majalis (gender/area/live/anjuman). */
export function applyFilters(majalis: Majlis[], filters: MajlisFilters): Majlis[] {
  return majalis.filter((m) => {
    if (filters.eventType && m.event_type !== filters.eventType) return false;
    if (filters.gender && m.gender_type !== filters.gender && m.gender_type !== 'both') return false;
    if (filters.area && m.area?.toLowerCase() !== filters.area.toLowerCase()) return false;
    if (filters.liveOnly && !m.youtube_url) return false;
    if (filters.anjumanIds && filters.anjumanIds.length > 0) {
      const majlisAnjumanIds = (m.anjumans ?? []).map((a) => a.id);
      const hasMatch = filters.anjumanIds.some((id) => majlisAnjumanIds.includes(id));
      if (!hasMatch) return false;
    }
    return true;
  });
}

export async function getMajalisForAnjumans(anjumanIds: string[]): Promise<Majlis[]> {
  if (anjumanIds.length === 0) return [];
  const { data, error } = await supabase
    .from('majlis_anjumans')
    .select(`majlis:majalis!inner ( ${SELECT_WITH_ANJUMANS} )`)
    .in('anjuman_id', anjumanIds)
    .eq('majlis.status', 'published');
  if (error) throw error;
  const rows = (data ?? []).map((r: any) => flattenAnjumans(r.majlis));
  // de-dupe (a Majlis can match on more than one followed Anjuman)
  const seen = new Set<string>();
  return rows.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
}

export async function getLiveMajalis(): Promise<{ liveNow: Majlis[]; upcoming: Majlis[] }> {
  const today = localTodayIso();
  const { data, error } = await supabase
    .from('majalis')
    .select(SELECT_WITH_ANJUMANS)
    .eq('status', 'published')
    .not('youtube_url', 'is', null)
    .gte('gregorian_date', today)
    .order('gregorian_date')
    .order('start_time')
    .limit(50);
  if (error) throw error;

  const all = (data ?? []).map(flattenAnjumans);
  const now = new Date();
  const liveNow: Majlis[] = [];
  const upcoming: Majlis[] = [];

  for (const m of all) {
    const start = new Date(`${m.gregorian_date}T${m.start_time}`);
    const end = m.end_time
      ? new Date(`${m.gregorian_date}T${m.end_time}`)
      : new Date(start.getTime() + 2 * 60 * 60 * 1000);
    if (now >= start && now <= end) liveNow.push(m);
    else if (start > now) upcoming.push(m);
  }

  return { liveNow, upcoming };
}

export async function getMySubmittedMajalis(userId: string): Promise<Majlis[]> {
  const { data, error } = await supabase
    .from('majalis')
    .select(SELECT_WITH_ANJUMANS)
    .eq('submitted_by', userId)
    .neq('status', 'deleted')
    .order('gregorian_date', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(flattenAnjumans);
}

/**
 * True once a Majlis's end time (or, if no end time was given, its start
 * time plus a 2-hour default duration) has passed — used to drop finished
 * Majalis from "Today's Majalis" on Home.
 */
export function isMajlisFinished(majlis: Majlis): boolean {
  const start = new Date(`${majlis.gregorian_date}T${majlis.start_time}`);
  const end = majlis.end_time
    ? new Date(`${majlis.gregorian_date}T${majlis.end_time}`)
    : new Date(start.getTime() + 2 * 60 * 60 * 1000);
  return end.getTime() < Date.now();
}
