-- Reference data: facts about programs and cards, the same for every user.
-- Everyone may read these tables; nobody can write to them through the API.

create table public.programs (
  id text primary key,                       -- IATA code: 'DL', 'UA', ...
  airline text not null,
  name text not null,
  currency_name text not null,
  cents_per_point numeric(6,3) not null check (cents_per_point > 0),
  qualifying_unit text not null,             -- what elite status is counted in
  notes text,
  sort_order int not null default 0
);

create table public.program_tiers (
  program_id text not null references public.programs on delete cascade,
  level int not null check (level between 0 and 4), -- 0 = no status, 4 = top; comparable across programs
  name text not null,
  threshold numeric not null default 0,
  primary key (program_id, level)
);

-- Airlines change their rules, so earning rates carry a start date.
-- A flight uses the newest row that is on or before its travel date.
create table public.fare_rates (
  program_id text not null references public.programs on delete cascade,
  fare_class text not null check (fare_class in ('basic','main','extra','first')),
  effective_from date not null default '2000-01-01',
  fare_name text not null,
  points_per_dollar numeric not null,
  points_per_dollar_with_card numeric not null,
  elite_bonus_applies boolean not null default true,
  qualifying_per_dollar numeric not null,
  primary key (program_id, fare_class, effective_from)
);

create table public.tier_bonuses (
  program_id text not null,
  level int not null,
  effective_from date not null default '2000-01-01',
  bonus_per_dollar numeric not null default 0, -- "+3 miles per dollar" programs
  bonus_pct numeric not null default 0,        -- "+25%" programs
  primary key (program_id, level, effective_from),
  foreign key (program_id, level) references public.program_tiers on delete cascade
);

create table public.credit_cards (
  id text primary key,
  program_id text not null references public.programs on delete cascade,
  name text not null,
  level int not null check (level between 1 and 3), -- 1 entry, 2 mid, 3 premium
  annual_fee numeric not null check (annual_fee >= 0),
  anniversary_points int not null default 0,
  qualifying_per_dollar numeric not null default 0,
  qualifying_headstart numeric not null default 0,
  confidence text not null check (confidence in ('issuer','secondary','estimate')),
  source_url text
);
create index on public.credit_cards (program_id);

create table public.card_rates (
  card_id text not null references public.credit_cards on delete cascade,
  category text not null check (category in ('airline','dining','grocery','gas','travel','other')),
  points_per_dollar numeric not null,
  primary key (card_id, category)
);

create table public.benefits (
  id text primary key,
  name text not null,
  unit text not null,
  default_value numeric not null check (default_value >= 0),
  description text not null,
  sort_order int not null default 0
);

-- Who hands out which benefit: either a status level or a credit card.
create table public.benefit_grants (
  id bigint generated always as identity primary key,
  benefit_id text not null references public.benefits on delete cascade,
  program_id text references public.programs on delete cascade,
  min_level int,
  card_id text references public.credit_cards on delete cascade,
  annual_limit numeric,                      -- null = no limit
  check ((card_id is not null and program_id is null and min_level is null)
      or (card_id is null and program_id is not null and min_level is not null))
);
create index on public.benefit_grants (benefit_id);

-- Read-only for everyone, including signed-out visitors.
do $$
declare t text;
begin
  foreach t in array array['programs','program_tiers','fare_rates','tier_bonuses',
                           'credit_cards','card_rates','benefits','benefit_grants'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('create policy "Anyone can read reference data" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;
