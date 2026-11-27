// Supabase Edge Function: notify-new-majlis
//
// Triggered by a Database Webhook on INSERT into `majalis`. Looks up which
// users follow any of the Anjumans on the new Majlis, and sends each of
// them an Expo push notification. Deploy with:
//   supabase functions deploy notify-new-majlis
// Then in the Supabase Dashboard: Database → Webhooks → create a webhook
// on table `majalis`, event INSERT, pointing at this function's URL.
//
// Note: this only fires for the Majlis row itself; the many-to-many
// Anjuman links are inserted a moment later by the app, so this function
// waits briefly and re-reads the join table before sending.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(async (req) => {
  const payload = await req.json();
  const majlis = payload.record;

  if (!majlis?.id) {
    return new Response('No majlis in payload', { status: 400 });
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  // Give the app a moment to insert the majlis_anjumans join rows.
  await new Promise((resolve) => setTimeout(resolve, 4000));

  const { data: joins } = await supabase
    .from('majlis_anjumans')
    .select('anjuman_id')
    .eq('majlis_id', majlis.id);

  const anjumanIds = (joins ?? []).map((j: { anjuman_id: string }) => j.anjuman_id);
  if (anjumanIds.length === 0) {
    return new Response('No anjumans linked yet', { status: 200 });
  }

  const { data: followers } = await supabase
    .from('followed_anjumans')
    .select('user_id')
    .in('anjuman_id', anjumanIds);

  const userIds = Array.from(new Set((followers ?? []).map((f: { user_id: string }) => f.user_id)));
  if (userIds.length === 0) {
    return new Response('No followers', { status: 200 });
  }

  const { data: tokens } = await supabase
    .from('push_tokens')
    .select('expo_push_token')
    .in('user_id', userIds);

  const pushTokens = (tokens ?? []).map((t: { expo_push_token: string }) => t.expo_push_token);
  if (pushTokens.length === 0) {
    return new Response('No push tokens for followers', { status: 200 });
  }

  const messages = pushTokens.map((token: string) => ({
    to: token,
    title: 'New Majlis from an Anjuman you follow',
    body: majlis.title,
    data: { majlisId: majlis.id },
  }));

  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(messages),
  });

  return new Response('Notifications sent', { status: 200 });
});
