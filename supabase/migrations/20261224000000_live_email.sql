-- Emails also go out through Brevo when private.mail points at it (auth_header then holds the Brevo API key).
-- Only confirmed addresses are emailed, so nobody can make the site write to a stranger.
create or replace function private.email_notification() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m private.mail; addr text; brevo boolean;
begin
  select * into m from private.mail;
  if not found then return new; end if;
  select email into addr from auth.users where id = new.user_id and email_confirmed_at is not null;
  if addr is null then return new; end if;
  brevo := m.url like 'https://api.brevo.com/%';
  perform net.http_post(
    url := m.url,
    headers := jsonb_strip_nulls(jsonb_build_object('Content-Type', 'application/json', case when brevo then 'api-key' else 'Authorization' end, m.auth_header)),
    body := case when brevo then jsonb_build_object(
      'sender', jsonb_build_object('email', m.from_email, 'name', 'Fizz Club'),
      'to', jsonb_build_array(jsonb_build_object('email', addr)),
      'subject', new.title, 'textContent', new.body)
    else jsonb_build_object(
      'From', jsonb_build_object('Email', m.from_email, 'Name', 'Fizz Club'),
      'To', jsonb_build_array(jsonb_build_object('Email', addr)),
      'Subject', new.title, 'Text', new.body) end);
  return new;
end $$;
