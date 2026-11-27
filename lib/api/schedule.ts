import { supabase } from '../supabase';
import { ScheduledMajlis } from '../../types/database';

const SELECT_WITH_MAJLIS = `*, majlis:majalis ( *, majlis_anjumans ( anjuman:anjumans (*) ) )`;

function flatten(row: any): ScheduledMajlis {
  if (row.majlis?.majlis_anjumans) {
    row.majlis.anjumans = row.majlis.majlis_anjumans.map((j: any) => j.anjuman).filter(Boolean);
    delete row.majlis.majlis_anjumans;
  }
  return row;
}

export async function addToSchedule(
  userId: string,
  majlisId: string,
  reminderMinutesBefore = 30
): Promise<void> {
  const { error } = await supabase
    .from('scheduled_majalis')
    .upsert(
      { user_id: userId, majlis_id: majlisId, reminder_minutes_before: reminderMinutesBefore },
      { onConflict: 'user_id,majlis_id', ignoreDuplicates: true }
    );
  if (error) throw error;
}

export async function removeFromSchedule(userId: string, majlisId: string): Promise<void> {
  const { error } = await supabase
    .from('scheduled_majalis')
    .delete()
    .eq('user_id', userId)
    .eq('majlis_id', majlisId);
  if (error) throw error;
}

export async function isScheduled(userId: string, majlisId: string): Promise<boolean> {
  const { data } = await supabase
    .from('scheduled_majalis')
    .select('id')
    .eq('user_id', userId)
    .eq('majlis_id', majlisId)
    .maybeSingle();
  return !!data;
}

export async function getMySchedule(userId: string): Promise<ScheduledMajlis[]> {
  const { data, error } = await supabase
    .from('scheduled_majalis')
    .select(SELECT_WITH_MAJLIS)
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map(flatten);
}
