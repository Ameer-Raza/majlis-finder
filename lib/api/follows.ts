import { supabase } from '../supabase';
import { FollowedAnjuman } from '../../types/database';

export async function followAnjuman(userId: string, anjumanId: string): Promise<void> {
  const { error } = await supabase
    .from('followed_anjumans')
    .upsert({ user_id: userId, anjuman_id: anjumanId }, { onConflict: 'user_id,anjuman_id', ignoreDuplicates: true });
  if (error) throw error;
}

export async function unfollowAnjuman(userId: string, anjumanId: string): Promise<void> {
  const { error } = await supabase
    .from('followed_anjumans')
    .delete()
    .eq('user_id', userId)
    .eq('anjuman_id', anjumanId);
  if (error) throw error;
}

export async function getFollowedAnjumans(userId: string): Promise<FollowedAnjuman[]> {
  const { data, error } = await supabase
    .from('followed_anjumans')
    .select('*, anjuman:anjumans(*)')
    .eq('user_id', userId);
  if (error) throw error;
  return data as FollowedAnjuman[];
}

export async function isFollowing(userId: string, anjumanId: string): Promise<boolean> {
  const { data } = await supabase
    .from('followed_anjumans')
    .select('id')
    .eq('user_id', userId)
    .eq('anjuman_id', anjumanId)
    .maybeSingle();
  return !!data;
}
