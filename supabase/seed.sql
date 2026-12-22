-- LOCAL ONLY. `supabase start` / `db reset` run this on your machine; it is never pushed to a live project.
insert into private.mail (url, from_email) values ('http://supabase_inbucket_fizzclub:8025/api/v1/send', 'door@fizzclub.test');

-- Local admin login: admin@fizzclub.test / local-admin-only
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-00000000ad01', 'authenticated', 'authenticated',
  'admin@fizzclub.test', extensions.crypt('local-admin-only', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-0000-0000-00000000ad01', '00000000-0000-0000-0000-00000000ad01', 'email',
  '{"sub":"00000000-0000-0000-0000-00000000ad01","email":"admin@fizzclub.test","email_verified":true}', now(), now(), now());
insert into private.admins values ('00000000-0000-0000-0000-00000000ad01');
