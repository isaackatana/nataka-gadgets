-- Create (or reset) the login for the OWNER / super admin, then make that account the owner.
-- 1. Run supabase/018_owner_role.sql first (or setup_database_all_in_one.sql).
-- 2. Change the email and password on the two lines marked CHANGE below, then run the whole file.
-- 3. Log in at your site address followed by /#/admin with that email and password.
-- If the email already exists, its password is reset and it is made the owner. Safe to run again.
-- Afterwards, delete this query from the SQL editor's saved snippets so the password is not kept there.
do $$
declare
  v_email    text := 'you@example.com';          -- CHANGE: the email you will log in with
  v_password text := 'CHANGE-to-a-long-password'; -- CHANGE: at least 10 characters
  v_id uuid; c record;
begin
  v_email := lower(trim(v_email));
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Please put your real email address in v_email.'; end if;
  if length(v_password) < 10 or v_password like 'CHANGE-to-%' then raise exception 'Please choose your own password of at least 10 characters in v_password.'; end if;
  if to_regclass('public.owners') is null then raise exception 'Run 018_owner_role.sql (or setup_database_all_in_one.sql) first.'; end if;

  select id into v_id from auth.users where lower(email) = v_email;
  if v_id is null then
    v_id := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email, extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v_id, v_id::text, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false), 'email', now(), now(), now());
    raise notice 'Created the login for %', v_email;
  else
    update auth.users set encrypted_password = extensions.crypt(v_password, extensions.gen_salt('bf')), email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now() where id = v_id;
    raise notice 'Reset the password for %', v_email;
  end if;
  -- The login system needs these text columns to be empty rather than null when a user is created with SQL.
  for c in select column_name from information_schema.columns where table_schema = 'auth' and table_name = 'users'
           and column_name in ('confirmation_token','recovery_token','email_change_token_new','email_change','email_change_token_current','phone_change','phone_change_token','reauthentication_token') loop
    execute format('update auth.users set %I = coalesce(%I, '''') where id = $1', c.column_name, c.column_name) using v_id;
  end loop;
  insert into public.owners (user_id) values (v_id) on conflict do nothing;
  raise notice 'Done. % is now the owner. Log in at /#/admin', v_email;
end $$;
