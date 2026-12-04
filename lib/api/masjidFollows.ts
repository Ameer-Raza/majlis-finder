import { supabase } from '../supabase';
import { Masjid } from '../../types/database';

export async function followMasjid(userId: string, masjidId: string): Promise<void> {
  const { error } = await supabase
    .from('followed_masjids')
    .upsert({ user_id: userId, masjid_id: masjidId }, { onConflict: 'user_id,masjid_id', ignoreDuplicates: true });
  if (error) throw error;
}

export async function unfollowMasjid(userId: string, masjidId: string): Promise<void> {
  const { error } = await supabase
    .from('followed_masjids')
    .delete()
    .eq('user_id', userId)
    .eq('masjid_id', masjidId);
  if (error) throw error;
}

export async function getFollowedMasjidIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from('followed_masjids').select('masjid_id').eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map((r: any) => r.masjid_id as string);
}

/** The masjids this person follows, with their current namaz timings. */
export async function getFollowedMasjids(userId: string): Promise<Masjid[]> {
  const { data, error } = await supabase
    .from('followed_masjids')
    .select('masjid:masjids ( * )')
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map((r: any) => r.masjid as Masjid).filter(Boolean);
}
