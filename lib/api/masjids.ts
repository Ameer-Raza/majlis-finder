import { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase';
import { Masjid, MasjidRequest, PrayerTimes } from '../../types/database';
import { NAMAZ_ADMIN_EMAIL } from '../../constants/config';

/**
 * UI check only: decides whether to show the "Review requests" button.
 * The database independently refuses approve/reject calls from anyone else.
 */
export function isNamazAdmin(session: Session | null): boolean {
  const email = session?.user.email?.toLowerCase();
  return !!email && email === NAMAZ_ADMIN_EMAIL;
}

export async function getMasjids(): Promise<Masjid[]> {
  const { data, error } = await supabase.from('masjids').select('*').order('name');
  if (error) throw error;
  return (data ?? []) as Masjid[];
}

export async function getMasjidById(id: string): Promise<Masjid | null> {
  const { data, error } = await supabase.from('masjids').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as Masjid) ?? null;
}

export async function updateMasjidTimings(id: string, times: PrayerTimes): Promise<void> {
  const { error } = await supabase
    .from('masjids')
    .update({ ...times, timings_updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export interface NewMasjidRequestInput {
  requestedBy: string;
  masjidName: string;
  personName: string;
  contactNumber: string;
  location: string;
  mapsLink?: string;
}

export async function submitMasjidRequest(input: NewMasjidRequestInput): Promise<void> {
  const { error } = await supabase.from('masjid_requests').insert({
    requested_by: input.requestedBy,
    masjid_name: input.masjidName,
    person_name: input.personName,
    contact_number: input.contactNumber,
    location: input.location,
    maps_link: input.mapsLink || null,
  });
  if (error) {
    if (error.code === '23505') {
      throw new Error('You already have a pending request for this masjid.');
    }
    throw error;
  }
}

export async function getMyMasjidRequests(userId: string): Promise<MasjidRequest[]> {
  const { data, error } = await supabase
    .from('masjid_requests')
    .select('*')
    .eq('requested_by', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as MasjidRequest[];
}

export async function adminGetPendingRequests(): Promise<MasjidRequest[]> {
  const { data, error } = await supabase
    .from('masjid_requests')
    .select('*')
    .eq('status', 'pending')
    .order('created_at');
  if (error) throw error;
  return (data ?? []) as MasjidRequest[];
}

export async function adminApproveRequest(requestId: string): Promise<void> {
  const { error } = await supabase.rpc('approve_masjid_request', { p_request_id: requestId });
  if (error) throw error;
}

export async function adminRejectRequest(requestId: string, note?: string): Promise<void> {
  const { error } = await supabase.rpc('reject_masjid_request', {
    p_request_id: requestId,
    p_note: note ?? null,
  });
  if (error) throw error;
}

/** Admin only (enforced by the database): removes a masjid and all of its Amaal. */
export async function deleteMasjid(id: string): Promise<void> {
  const { error } = await supabase.from('masjids').delete().eq('id', id);
  if (error) throw error;
}
