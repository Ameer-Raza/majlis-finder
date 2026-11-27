import { supabase } from '../supabase';
import { Anjuman } from '../../types/database';

export async function searchAnjumans(query: string): Promise<Anjuman[]> {
  let req = supabase.from('anjumans').select('*').order('name');
  if (query.trim()) {
    req = req.ilike('name', `%${query.trim()}%`);
  }
  const { data, error } = await req.limit(50);
  if (error) throw error;
  return data as Anjuman[];
}

export async function createAnjuman(name: string, createdBy: string): Promise<Anjuman> {
  const { data, error } = await supabase
    .from('anjumans')
    .insert({ name: name.trim(), created_by: createdBy })
    .select()
    .single();
  if (error) throw error;
  return data as Anjuman;
}

export async function getAllAnjumans(): Promise<Anjuman[]> {
  const { data, error } = await supabase.from('anjumans').select('*').order('name');
  if (error) throw error;
  return data as Anjuman[];
}
