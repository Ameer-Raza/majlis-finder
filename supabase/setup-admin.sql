-- ============================================================================
-- RUN THIS SECOND — after you've signed up once in the app with your email.
-- Run in Supabase SQL Editor. Replace the placeholder values first.
-- ============================================================================

-- 1) Make your own account an admin (replace with the email you signed up with)
update profiles
set is_admin = true
where email = 'YOUR_EMAIL_HERE@example.com';

-- 2) Set the admin panel username/password (replace both placeholders).
--    This is the ID + password you'll type on the hidden Admin screen —
--    separate from your email OTP login. Choose your own values here.
insert into admin_credentials (username, password_hash)
values ('YOUR_ADMIN_USERNAME', crypt('YOUR_ADMIN_PASSWORD', gen_salt('bf')))
on conflict (username) do update set password_hash = excluded.password_hash;
