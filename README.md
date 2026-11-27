# Majlis Finder

## Setup — do this first

### 1. Database
In your Supabase project → SQL Editor:
1. Run `supabase/schema.sql` (whole file, once) — creates all tables, RLS
   policies, the storage bucket, and seeds your 11 Anjumans.
2. Open the app once and sign in with your own email (this creates your
   profile row).
3. Edit `supabase/setup-admin.sql` — replace the placeholder email and
   choose your own admin ID/password — then run it. This makes your
   account an admin and sets the Admin-screen login credentials.

### 2. Run the app
```
npm install
npx expo start
```
Scan the QR code with Expo Go (Android) or press `a` for an emulator.

### 3. (Optional but needed for followed-Anjuman notifications)
Deploy the Edge Function so followers get notified when a new Majlis is
posted for an Anjuman they follow:
```
npx supabase functions deploy notify-new-majlis
```
Then in the Supabase Dashboard → Database → Webhooks, create a webhook on
table `majalis`, event `INSERT`, pointing at the deployed function's URL.
Without this step, everything else works — only that specific notification
won't fire.

### 4. (Optional) Web fallback for shared links
See `majlis-finder-web/README.md` — a separate small Next.js project,
deployable free on Vercel, shown to people who tap a shared Majlis link
without the app installed.

## What's built
- Email OTP auth (phone number collected but not used for login)
- Home, Calendar (Gregorian + Hijri), Map (OpenStreetMap via WebView — no
  Google Maps key needed), Add Majlis, My Schedule, Search, Majlis Live
- Follow Anjuman (notifications even without scheduling) + per-item
  schedule reminders (local notifications)
- Share links + deep-link resolver (`majlisfinder://m/{id}`)
- Report system + full Admin panel (hidden entry in Profile → separate
  ID/password login → Reports, Majalis moderation, Anjuman management,
  Hijri date overrides)
- Row Level Security on every table; 5-Majlis/day submission limit
  enforced server-side

## Still to do before a real Play Store launch
- Real app icon / adaptive icon assets (currently Expo defaults)
- A real domain for share links (currently a placeholder in
  `lib/deepLinks.ts` — update `WEB_BASE_URL` once you own one, and add the
  matching `assetlinks.json` for Android App Links verification)
- Testing on a real device end-to-end (this was built and typechecked, but
  not run live — see note below)
- Privacy Policy / Terms page (required by Google Play) — not yet drafted
- EAS production build + Play Console submission (Phase 15) — `eas.json`
  is in place; run `eas build --platform android --profile production`
  once you have an EAS + Play Console account

## Renaming the app later
- In-app text: change `APP_NAME` in `constants/config.ts`.
- Actual Android app name/icon: change `expo.name` in `app.json` (needs a
  rebuild).

## Important note on testing
This was built in a chat environment that can write and typecheck code but
can't run a live Expo server or an Android device/emulator. Everything
here passes `npx tsc --noEmit` with zero errors, but hasn't been
click-tested. Expect a handful of small runtime bugs on first real run —
normal for a build this size. Claude Code is a much better fit for the
run-fix-iterate loop from here.
