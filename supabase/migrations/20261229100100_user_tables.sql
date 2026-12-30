-- User data: every row belongs to one person, enforced by RLS.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '' check (char_length(display_name) <= 40),
  home_airport text check (home_airport ~ '^[A-Z]{3}$'),
  is_public boolean not null default false,  -- sharing is opt-in
  is_sample boolean not null default false,  -- seeded demo people
  created_at timestamptz not null default now()
);

create table public.memberships (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  program_id text not null references public.programs,
  level int not null default 0,
  is_primary boolean not null default false,
  primary key (user_id, program_id),
  foreign key (program_id, level) references public.program_tiers
);
create unique index one_primary_program on public.memberships (user_id) where is_primary;

create table public.user_cards (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  card_id text not null references public.credit_cards,
  primary key (user_id, card_id)
);

-- Someone's personal opinion of what a point is worth.
create table public.user_valuations (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  program_id text not null references public.programs,
  cents_per_point numeric(6,3) not null check (cents_per_point > 0 and cents_per_point <= 20),
  primary key (user_id, program_id)
);

create table public.flights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  program_id text not null references public.programs,
  occurred_on date not null,
  origin text not null check (origin ~ '^[A-Z]{3}$'),
  destination text not null check (destination ~ '^[A-Z]{3}$'),
  fare_class text not null check (fare_class in ('basic','main','extra','first')),
  amount numeric(10,2) not null check (amount > 0 and amount <= 100000),
  card_id text,
  points_posted int check (points_posted >= 0), -- what the airline really credited, if known
  created_at timestamptz not null default now(),
  -- You can only pay with a card you have added, so its fee is always counted.
  foreign key (user_id, card_id) references public.user_cards (user_id, card_id)
);

create table public.card_spend (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  card_id text not null,
  occurred_on date not null,
  category text not null check (category in ('airline','dining','grocery','gas','travel','other')),
  amount numeric(10,2) not null check (amount > 0 and amount <= 1000000),
  created_at timestamptz not null default now(),
  foreign key (user_id, card_id) references public.user_cards (user_id, card_id)
);

create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  program_id text not null references public.programs,
  occurred_on date not null,
  description text not null check (char_length(description) between 1 and 80),
  points_used int not null check (points_used > 0),
  cash_price numeric(10,2) not null check (cash_price > 0),
  taxes_paid numeric(10,2) not null default 0 check (taxes_paid >= 0),
  created_at timestamptz not null default now(),
  check (cash_price > taxes_paid)
);

create table public.benefit_uses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  program_id text not null references public.programs,
  benefit_id text not null references public.benefits,
  occurred_on date not null,
  quantity numeric not null check (quantity > 0 and quantity <= 5000),
  unit_value numeric(10,2) not null check (unit_value >= 0 and unit_value <= 5000),
  created_at timestamptz not null default now()
);

-- Every page asks for "my rows, by date", so index exactly that.
create index on public.flights (user_id, occurred_on);
create index on public.card_spend (user_id, occurred_on);
create index on public.redemptions (user_id, occurred_on);
create index on public.benefit_uses (user_id, occurred_on);

-- (select auth.uid()) is evaluated once per query; a bare auth.uid() runs once per row.
do $$
declare t text;
begin
  foreach t in array array['memberships','user_cards','user_valuations',
                           'flights','card_spend','redemptions','benefit_uses'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy "Owners manage their own rows" on public.%I
      for all to authenticated
      using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id)$p$, t);
  end loop;
end $$;

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- Column-level grant: users cannot touch id or is_sample, even on their own row.
grant update (handle, display_name, home_airport, is_public) on public.profiles to authenticated;
create policy "Read your own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Update your own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Not exposed through the API.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Every new account gets a profile with a placeholder handle.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, handle, display_name)
  values (new.id,
          'flier_' || substr(replace(new.id::text, '-', ''), 1, 12),
          left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 40));
  return new;
end $$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();
