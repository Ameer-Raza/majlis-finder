import { supabase } from '../supabase';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';

/** Uploads a locally-picked image to the majlis-posters bucket and returns its public URL. */
export async function uploadPoster(localUri: string, userId: string): Promise<string> {
  const base64 = await FileSystem.readAsStringAsync(localUri, { encoding: FileSystem.EncodingType.Base64 });
  const ext = localUri.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${userId}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from('majlis-posters')
    .upload(path, decode(base64), { contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}` });

  if (error) throw error;

  const { data } = supabase.storage.from('majlis-posters').getPublicUrl(path);
  return data.publicUrl;
}
