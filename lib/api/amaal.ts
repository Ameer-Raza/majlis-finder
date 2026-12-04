import { supabase } from '../supabase';
import { Amaal, ScheduledAmaal } from '../../types/database';
import { localTodayIso } from '../time';

const SELECT_WITH_MASJID = `*, masjid:masjids ( id, name, area, address, maps_link )`;

export interface AmaalInput {
  masjid_id: string;
  title: string;
  qibla_name?: string | null;
  amaal_date: string;
  start_time: string;
  end_time?: string | null;
  contact_number?: string | null;
  additional_info?: string | null;
  submitted_by: string;
}

export async function createAmaal(input: AmaalInput): Promise<Amaal> {
  const { data, error } = await supabase.from('amaal').insert(input).select().single();
  if (error) throw error;
  return data as Amaal;
}

export async function updateAmaal(id: string, input: Partial<Omit<AmaalInput, 'submitted_by' | 'masjid_id'>>): Promise<void> {
  const { error } = await supabase.from('amaal').update(input).eq('id', id);
  if (error) throw error;
}

export async function deleteAmaal(id: string): Promise<void> {
  const { error } = await supabase.from('amaal').delete().eq('id', id);
  if (error) throw error;
}

export async function getAmaalById(id: string): Promise<Amaal | null> {
  const { data, error } = await supabase
    .from('amaal')
    .select(SELECT_WITH_MASJID)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as unknown as Amaal) ?? null;
}

/** True once the end time (or, without one, start + 2 hours) has passed. */
export function isAmaalFinished(a: Amaal): boolean {
  const start = new Date(`${a.amaal_date}T${a.start_time}`);
  const end = a.end_time
    ? new Date(`${a.amaal_date}T${a.end_time}`)
    : new Date(start.getTime() + 2 * 60 * 60 * 1000);
  return end.getTime() < Date.now();
}

/** Today's and future Amaal across all masjids, soonest first. */
export async function getUpcomingAmaal(): Promise<Amaal[]> {
  const { data, error } = await supabase
    .from('amaal')
    .select(SELECT_WITH_MASJID)
    .gte('amaal_date', localTodayIso())
    .order('amaal_date')
    .order('start_time')
    .limit(100);
  if (error) throw error;
  return ((data ?? []) as unknown as Amaal[]).filter((a) => !isAmaalFinished(a));
}

export async function getUpcomingAmaalForMasjid(masjidId: string): Promise<Amaal[]> {
  const { data, error } = await supabase
    .from('amaal')
    .select(SELECT_WITH_MASJID)
    .eq('masjid_id', masjidId)
    .gte('amaal_date', localTodayIso())
    .order('amaal_date')
    .order('start_time');
  if (error) throw error;
  return ((data ?? []) as unknown as Amaal[]).filter((a) => !isAmaalFinished(a));
}

// ---- My Schedule ----------------------------------------------------------

export async function addAmaalToSchedule(userId: string, amaalId: string, reminderMinutesBefore = 30): Promise<void> {
  const { error } = await supabase
    .from('scheduled_amaal')
    .upsert(
      { user_id: userId, amaal_id: amaalId, reminder_minutes_before: reminderMinutesBefore },
      { onConflict: 'user_id,amaal_id', ignoreDuplicates: true }
    );
  if (error) throw error;
}

export async function removeAmaalFromSchedule(userId: string, amaalId: string): Promise<void> {
  const { error } = await supabase
    .from('scheduled_amaal')
    .delete()
    .eq('user_id', userId)
    .eq('amaal_id', amaalId);
  if (error) throw error;
}

export async function isAmaalScheduled(userId: string, amaalId: string): Promise<boolean> {
  const { data } = await supabase
    .from('scheduled_amaal')
    .select('id')
    .eq('user_id', userId)
    .eq('amaal_id', amaalId)
    .maybeSingle();
  return !!data;
}

export async function getMyScheduledAmaal(userId: string): Promise<ScheduledAmaal[]> {
  const { data, error } = await supabase
    .from('scheduled_amaal')
    .select(`*, amaal:amaal ( ${SELECT_WITH_MASJID} )`)
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []) as unknown as ScheduledAmaal[];
}

// ---- Calendar -------------------------------------------------------------

/** Dates in a range that have at least one Amaal (for the calendar dots). */
export async function getDatesWithAmaal(startDate: string, endDate: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('amaal')
    .select('amaal_date')
    .gte('amaal_date', startDate)
    .lte('amaal_date', endDate);
  if (error) throw error;
  return Array.from(new Set((data ?? []).map((r: any) => r.amaal_date as string)));
}

export async function getAmaalForDate(date: string): Promise<Amaal[]> {
  const { data, error } = await supabase
    .from('amaal')
    .select(SELECT_WITH_MASJID)
    .eq('amaal_date', date)
    .order('start_time');
  if (error) throw error;
  return (data ?? []) as unknown as Amaal[];
}
