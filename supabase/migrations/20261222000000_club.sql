-- FIZZ CLUB: flavours, member details, preorders, notifications.
-- Browsers can read their own rows; every write that matters goes through a function below.
create extension if not exists pg_net with schema extensions;
create schema private;

create table private.admins (user_id uuid primary key references auth.users on delete cascade);
-- Email delivery. Empty = on-site notifications only.
create table private.mail (
  id boolean primary key default true check (id),
  url text not null, auth_header text, from_email text not null
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from private.admins where user_id = (select auth.uid())) $$;

create table public.flavors (
  id text primary key,
  name text not null,
  price_cents int not null check (price_cents > 0),  -- one six-pack
  active boolean not null default true
);
insert into public.flavors values
  ('citrus', 'Citrus Riot', 1800), ('berry', 'Berry Static', 1800), ('mango', 'Mango Volt', 1800);

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  full_name text not null check (length(trim(full_name)) between 1 and 120),
  phone text not null check (phone ~ '^[0-9+() .-]{6,24}$'),
  address_line1 text not null check (length(trim(address_line1)) between 1 and 200),
  address_line2 text not null default '' check (length(address_line2) <= 200),
  city text not null check (length(trim(city)) between 1 and 100),
  region text not null default '' check (length(region) <= 100),
  postal_code text not null check (length(trim(postal_code)) between 1 and 20),
  country text not null check (length(trim(country)) between 1 and 80)
);

create type public.preorder_status as enum ('reserved', 'confirmed', 'shipped', 'cancelled');
create table public.preorders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 101) unique,
  user_id uuid not null references auth.users on delete cascade,
  status public.preorder_status not null default 'reserved',
  total_cents int not null,
  email text not null,
  ship_to jsonb not null,  -- the address as it was when the preorder was placed
  created_at timestamptz not null default now()
);
create index on public.preorders (user_id);
create table public.preorder_items (
  preorder_id uuid references public.preorders on delete cascade,
  flavor_id text references public.flavors,
  packs int not null check (packs between 1 and 24),
  unit_cents int not null,
  primary key (preorder_id, flavor_id)
);
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

alter table public.flavors enable row level security;
alter table public.profiles enable row level security;
alter table public.preorders enable row level security;
alter table public.preorder_items enable row level security;
alter table public.notifications enable row level security;

create policy "anyone reads flavors" on public.flavors for select using (true);
create policy "own profile: read" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "own profile: add" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "own profile: edit" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own or admin: preorders" on public.preorders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "own or admin: items" on public.preorder_items for select to authenticated
  using (exists (select 1 from public.preorders p where p.id = preorder_id));
create policy "own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));

revoke all on all tables in schema public from anon, authenticated;
grant select on public.flavors to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.preorders, public.preorder_items, public.notifications to authenticated;

-- Prices are looked up here, never taken from the browser. items: {"citrus": 2, "mango": 1}
create function public.place_preorder(items jsonb) returns public.preorders
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  who public.profiles;
  o public.preorders;
  line record;
  total int := 0;
begin
  if uid is null then raise exception 'Log in to preorder.'; end if;
  select * into who from public.profiles where id = uid;
  if not found then raise exception 'Add your delivery details first.'; end if;
  if items is null or jsonb_typeof(items) <> 'object' or items = '{}'::jsonb then
    raise exception 'Pick at least one pack.';
  end if;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  if (select count(*) from public.preorders where user_id = uid and status = 'reserved') >= 10 then
    raise exception 'You already have 10 open preorders. Cancel one to make another.';
  end if;

  insert into public.preorders (user_id, total_cents, email, ship_to)
  values (uid, 0, (select email from auth.users where id = uid), to_jsonb(who) - 'id')
  returning * into o;

  for line in select key, value from jsonb_each_text(items) loop
    if line.value !~ '^[0-9]{1,2}$' or line.value::int not between 1 and 24 then
      raise exception 'Choose between 1 and 24 packs of each flavor.';
    end if;
    insert into public.preorder_items
      select o.id, f.id, line.value::int, f.price_cents
      from public.flavors f where f.id = line.key and f.active;
    if not found then raise exception 'That flavor is not available.'; end if;
  end loop;

  select sum(packs * unit_cents) into total from public.preorder_items where preorder_id = o.id;
  update public.preorders set total_cents = total where id = o.id returning * into o;
  insert into public.notifications (user_id, title, body) values (uid,
    'You''re on the list. Preorder FC-' || o.number,
    'We saved your cans. Payments are coming soon, so you haven''t been charged. We''ll tell you when that changes.');
  return o;
end $$;

create function public.cancel_preorder(preorder uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  update public.preorders set status = 'cancelled'
  where id = preorder and user_id = auth.uid() and status = 'reserved' returning number into n;
  if not found then raise exception 'Only reserved preorders can be cancelled.'; end if;
  insert into public.notifications (user_id, title, body)
  values (auth.uid(), 'Preorder FC-' || n || ' is cancelled', 'Nothing was charged. The door stays open.');
end $$;

create function public.set_preorder_status(preorder uuid, new_status public.preorder_status) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.preorders;
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  update public.preorders set status = new_status
  where id = preorder and status <> new_status returning * into o;
  if not found then return; end if;
  insert into public.notifications (user_id, title, body) values (o.user_id,
    'Preorder FC-' || o.number || ' is ' || new_status,
    case new_status
      when 'confirmed' then 'Your cans are locked in. Next stop: the fridge van.'
      when 'shipped' then 'Your cans are on the way. Clear a shelf in the fridge.'
      when 'cancelled' then 'We had to cancel this one. You weren''t charged.'
      else 'Your preorder is back on the list.' end);
end $$;

create function public.mark_notifications_read() returns void
language sql security definer set search_path = '' as
$$ update public.notifications set read_at = now() where user_id = auth.uid() and read_at is null $$;

-- Removes the login and, by cascade, the profile, preorders and notifications.
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as
$$ delete from auth.users where id = auth.uid() $$;

-- Every notification is also emailed when private.mail is filled in.
-- shortcut: speaks Mailpit's local API; swap the JSON body for the live email provider at deploy.
create function private.email_notification() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m private.mail; addr text;
begin
  select * into m from private.mail;
  if not found then return new; end if;
  select email into addr from auth.users where id = new.user_id;
  perform net.http_post(
    url := m.url,
    headers := jsonb_strip_nulls(jsonb_build_object('Content-Type', 'application/json', 'Authorization', m.auth_header)),
    body := jsonb_build_object(
      'From', jsonb_build_object('Email', m.from_email, 'Name', 'Fizz Club'),
      'To', jsonb_build_array(jsonb_build_object('Email', addr)),
      'Subject', new.title, 'Text', new.body));
  return new;
end $$;
create trigger email_notification after insert on public.notifications
  for each row execute function private.email_notification();

revoke execute on all functions in schema public from public, anon;
grant execute on function public.is_admin(), public.place_preorder(jsonb), public.cancel_preorder(uuid),
  public.set_preorder_status(uuid, public.preorder_status), public.mark_notifications_read(),
  public.delete_my_account() to authenticated;

alter publication supabase_realtime add table public.notifications, public.preorders;
