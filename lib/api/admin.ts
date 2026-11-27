import { supabase } from '../supabase';
import { Majlis, Report } from '../../types/database';

export async function verifyAdminCredentials(username: string, password: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('verify_admin_credentials', {
    p_username: username,
    p_password: password,
  });
  if (error) throw error;
  return !!data;
}

export async function adminGetAllMajalis(): Promise<Majlis[]> {
  const { data, error } = await supabase
    .from('majalis')
    .select('*, majlis_anjumans ( anjuman:anjumans (*) )')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((row: any) => {
    const anjumans = (row.majlis_anjumans ?? []).map((j: any) => j.anjuman).filter(Boolean);
    const { majlis_anjumans, ...rest } = row;
    return { ...rest, anjumans };
  });
}

export async function adminSearchMajalis(query: string): Promise<Majlis[]> {
  const { data, error } = await supabase
    .from('majalis')
    .select('*')
    .ilike('title', `%${query}%`)
    .limit(100);
  if (error) throw error;
  return data as Majlis[];
}

export async function adminSetMajlisStatus(id: string, status: 'published' | 'hidden' | 'deleted'): Promise<void> {
  const { error } = await supabase.from('majalis').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function adminGetOpenReports(): Promise<Report[]> {
  const { data, error } = await supabase
    .from('reports')
    .select('*, majlis:majalis(*)')
    .eq('status', 'open')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Report[];
}

export async function adminResolveReport(reportId: string): Promise<void> {
  const { error } = await supabase.from('reports').update({ status: 'resolved' }).eq('id', reportId);
  if (error) throw error;
}

export async function adminSetHijriOverride(gregorianDate: string, hijriDisplay: string, setBy: string): Promise<void> {
  const { error } = await supabase
    .from('islamic_date_overrides')
    .upsert({ gregorian_date: gregorianDate, hijri_date_display: hijriDisplay, set_by: setBy }, { onConflict: 'gregorian_date' });
  if (error) throw error;
}

export async function adminDeleteAnjuman(id: string): Promise<void> {
  const { error } = await supabase.from('anjumans').delete().eq('id', id);
  if (error) throw error;
}
