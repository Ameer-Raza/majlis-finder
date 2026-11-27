import { supabase } from '../supabase';
import { ReportReason, Report } from '../../types/database';

export async function submitReport(
  majlisId: string,
  reportedBy: string | null,
  reason: ReportReason,
  details?: string
): Promise<void> {
  const { error } = await supabase
    .from('reports')
    .insert({ majlis_id: majlisId, reported_by: reportedBy, reason, details: details || null });
  if (error) throw error;
}

export async function getOpenReports(): Promise<Report[]> {
  const { data, error } = await supabase
    .from('reports')
    .select('*, majlis:majalis(*)')
    .eq('status', 'open')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Report[];
}

export async function resolveReport(reportId: string): Promise<void> {
  const { error } = await supabase.from('reports').update({ status: 'resolved' }).eq('id', reportId);
  if (error) throw error;
}
