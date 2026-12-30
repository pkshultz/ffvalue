-- Valuation engine
-- net value = points earned x value per point + benefits used - card fees
-- It lives in Postgres so the dashboard, comparison and community pages can
-- never disagree, and nobody can post a made-up score from their browser.

-- "past" = the last 12 months including today. "future" = the next 12 months.
create function private.in_period(d date, p_period text) returns boolean
language sql stable set search_path = '' as $$
  select case p_period
    when 'past'   then d > (current_date - interval '1 year')::date and d <= current_date
    when 'future' then d > current_date and d <= (current_date + interval '1 year')::date
    else false end
$$;

-- Which card in p_program stands in for each card the user holds?
-- p_all = false: only cards that really belong to the program.
-- p_all = true:  the closest card of the same level or lower ("what if").
create function private.mapped_cards(p_user uuid, p_program text, p_all boolean)
returns table (from_card text, to_card text)
language sql stable set search_path = '' as $$
  select uc.card_id,
         case when c.program_id = p_program then c.id
              else (select k.id from public.credit_cards k
                    where k.program_id = p_program
                    order by (k.level <= c.level) desc,
                             case when k.level <= c.level then -k.level else k.level end
                    limit 1)
         end
  from public.user_cards uc
  join public.credit_cards c on c.id = uc.card_id
  where uc.user_id = p_user and (p_all or c.program_id = p_program)
$$;

-- The core calculation, for one user in one program at one status level.
-- p_all:      false = what really happened there; true = replay ALL activity there.
-- p_standard: true = ignore personal valuations, so members compare like for like.
create function private.program_value(
  p_user uuid, p_program text, p_level int, p_period text, p_all boolean, p_standard boolean
) returns table (
  flight_points numeric, card_points numeric, cents_per_point numeric,
  points_value numeric, benefits_value numeric, card_fees numeric, net_value numeric,
  flight_spend numeric, card_spend numeric, qualifying numeric
)
language sql stable set search_path = '' as $$
  with cards as (select * from private.mapped_cards(p_user, p_program, p_all)),
  held as (select distinct k.* from cards join public.credit_cards k on k.id = cards.to_card),
  flown as (
    select f.amount,
      case when f.points_posted is not null and f.program_id = p_program then f.points_posted
      else round(f.amount
        * (case when exists (select 1 from held) then r.points_per_dollar_with_card else r.points_per_dollar end
           + case when r.elite_bonus_applies then b.bonus_per_dollar else 0 end)
        * (1 + case when r.elite_bonus_applies then b.bonus_pct else 0 end))
      end as points,
      f.amount * r.qualifying_per_dollar as qual
    from public.flights f
    cross join lateral (
      select * from public.fare_rates x
      where x.program_id = p_program and x.fare_class = f.fare_class and x.effective_from <= f.occurred_on
      order by x.effective_from desc limit 1) r
    cross join lateral (
      select * from public.tier_bonuses x
      where x.program_id = p_program and x.level = p_level and x.effective_from <= f.occurred_on
      order by x.effective_from desc limit 1) b
    where f.user_id = p_user and (p_all or f.program_id = p_program)
      and private.in_period(f.occurred_on, p_period)
  ),
  charges as (
    -- everyday spending
    select s.amount, cards.to_card, s.category, true as counts_as_card_spend
    from public.card_spend s join cards on cards.from_card = s.card_id
    where s.user_id = p_user and private.in_period(s.occurred_on, p_period)
    union all
    -- plane tickets bought with the card; the airline rate needs a matching airline
    select f.amount, cards.to_card,
           case when p_all or f.program_id = p_program then 'airline' else 'other' end, false
    from public.flights f join cards on cards.from_card = f.card_id
    where f.user_id = p_user and private.in_period(f.occurred_on, p_period)
  ),
  charged as (
    select round(c.amount * cr.points_per_dollar) as points, c.amount, c.counts_as_card_spend,
           c.amount * k.qualifying_per_dollar as qual
    from charges c
    join public.card_rates cr on cr.card_id = c.to_card and cr.category = c.category
    join public.credit_cards k on k.id = c.to_card
  ),
  used as (
    select u.benefit_id, u.program_id = p_program as is_real,
           sum(u.quantity) as qty,
           sum(u.quantity * case when p_standard then least(u.unit_value, bn.default_value) else u.unit_value end) as value
    from public.benefit_uses u join public.benefits bn on bn.id = u.benefit_id
    where u.user_id = p_user and (p_all or u.program_id = p_program)
      and private.in_period(u.occurred_on, p_period)
    group by 1, 2
  ),
  allowance as (
    select g.benefit_id, bool_or(g.annual_limit is null) as unlimited, sum(g.annual_limit) as cap
    from public.benefit_grants g
    where (g.program_id = p_program and g.min_level <= p_level)
       or g.card_id in (select id from held)
    group by 1
  ),
  perks as (
    -- Benefits really received here count in full. Benefits received elsewhere count
    -- only if this program offers them too, up to whatever allowance is left.
    select sum(case
        when u.is_real then u.value
        when a.benefit_id is null then 0
        when a.unlimited then u.value
        else u.value / u.qty * least(u.qty, greatest(a.cap - coalesce(
               (select r.qty from used r where r.is_real and r.benefit_id = u.benefit_id), 0), 0))
      end) as value
    from used u left join allowance a using (benefit_id)
  ),
  totals as (
    select
      coalesce((select sum(points) from flown), 0) as fp,
      coalesce((select sum(points) from charged), 0)
        + coalesce((select sum(anniversary_points) from held), 0) as cp,
      coalesce((select v.cents_per_point from public.user_valuations v
                where v.user_id = p_user and v.program_id = p_program and not p_standard),
               (select p.cents_per_point from public.programs p where p.id = p_program)) as cpp,
      coalesce((select value from perks), 0) as bv,
      coalesce((select sum(annual_fee) from held), 0) as fees,
      coalesce((select sum(amount) from flown), 0) as fs,
      coalesce((select sum(amount) from charged where counts_as_card_spend), 0) as cs,
      coalesce((select sum(qual) from flown), 0) + coalesce((select sum(qual) from charged), 0)
        + coalesce((select sum(qualifying_headstart) from held), 0) as q
  )
  select fp, cp, cpp, round((fp + cp) * cpp / 100, 2), round(bv, 2), fees,
         round((fp + cp) * cpp / 100 + bv - fees, 2), fs, cs, round(q)
  from totals
$$;

-- Public API: the caller's own value, by program. Security invoker, so RLS applies.
create function public.my_value(p_period text default 'past')
returns table (
  program_id text, tier_name text, flight_points numeric, card_points numeric,
  cents_per_point numeric, points_value numeric, benefits_value numeric, card_fees numeric,
  net_value numeric, flight_spend numeric, card_spend numeric
)
language sql stable set search_path = '' as $$
  select p.id, t.name, v.flight_points, v.card_points, v.cents_per_point, v.points_value,
         v.benefits_value, v.card_fees, v.net_value, v.flight_spend, v.card_spend
  from public.programs p
  left join public.memberships m on m.program_id = p.id and m.user_id = auth.uid()
  join public.program_tiers t on t.program_id = p.id and t.level = coalesce(m.level, 0)
  cross join lateral private.program_value(auth.uid(), p.id, t.level, p_period, false, false) v
  where m.user_id is not null or v.flight_spend > 0 or v.card_spend > 0
     or v.card_fees > 0 or v.card_points > 0 or v.benefits_value > 0
  order by p.sort_order
$$;

-- Public API: the same year replayed in every program.
-- 'matched' = same relative status everywhere; 'earned' = only what this activity earns.
create function public.compare_programs(p_period text default 'past', p_status_mode text default 'matched')
returns table (
  program_id text, tier_name text, card_names text[], flight_points numeric, card_points numeric,
  cents_per_point numeric, points_value numeric, benefits_value numeric, card_fees numeric,
  net_value numeric, qualifying numeric
)
language sql stable set search_path = '' as $$
  select p.id, t.name,
    array(select distinct k.name from private.mapped_cards(auth.uid(), p.id, true) mc
          join public.credit_cards k on k.id = mc.to_card order by 1),
    v.flight_points, v.card_points, v.cents_per_point, v.points_value, v.benefits_value,
    v.card_fees, v.net_value, v.qualifying
  from public.programs p
  cross join lateral private.program_value(auth.uid(), p.id, 0, p_period, true, false) base
  cross join lateral (
    select x.level, x.name from public.program_tiers x
    where x.program_id = p.id
      and case when p_status_mode = 'earned' then x.threshold <= base.qualifying
          else x.level <= coalesce((select max(m.level) from public.memberships m where m.user_id = auth.uid()), 0) end
    order by x.level desc limit 1) t
  cross join lateral private.program_value(auth.uid(), p.id, t.level, p_period, true, false) v
  order by v.net_value desc
$$;

-- Public API: the community board. Security definer, because it totals other members'
-- rows. It therefore returns only totals, only for members who chose to share, plus
-- the caller.
create function public.community_members()
returns table (
  handle text, display_name text, home_airport text, is_me boolean, is_sample boolean,
  program_id text, level int, tier_name text, points_value numeric, benefits_value numeric,
  card_fees numeric, net_value numeric, total_spend numeric, return_pct numeric
)
language sql stable security definer set search_path = '' as $$
  select pr.handle, pr.display_name, pr.home_airport, pr.id = auth.uid(), pr.is_sample,
         mp.program_id, mp.level, t.name, s.pv, s.bv, s.fees, s.net, s.spend,
         round(100 * s.net / s.spend, 1)
  from public.profiles pr
  join public.memberships mp on mp.user_id = pr.id and mp.is_primary
  join public.program_tiers t on t.program_id = mp.program_id and t.level = mp.level
  cross join lateral (
    select sum(v.points_value) pv, sum(v.benefits_value) bv, sum(v.card_fees) fees,
           sum(v.net_value) net, sum(v.flight_spend + v.card_spend) spend
    from public.programs p
    left join public.memberships m on m.program_id = p.id and m.user_id = pr.id
    cross join lateral private.program_value(pr.id, p.id, coalesce(m.level, 0), 'past', false, true) v
  ) s
  where auth.uid() is not null and (pr.is_public or pr.id = auth.uid())
    and s.spend >= 500   -- tiny totals make return percentages meaningless
  order by s.net desc
$$;

-- Public API: how many sharing members use each benefit, and do I?
create function public.community_benefits()
returns table (benefit_id text, name text, member_share numeric, avg_value numeric, my_value numeric)
language sql stable security definer set search_path = '' as $$
  with members as (select id from public.profiles where is_public and id is distinct from auth.uid()),
  per_member as (
    select u.user_id, u.benefit_id, sum(u.quantity * least(u.unit_value, b.default_value)) as value
    from public.benefit_uses u join public.benefits b on b.id = u.benefit_id
    where private.in_period(u.occurred_on, 'past')
      and (u.user_id = auth.uid() or u.user_id in (select id from members))
    group by 1, 2)
  select b.id, b.name,
    round(100.0 * count(pm.user_id) filter (where pm.user_id is distinct from auth.uid())
          / nullif((select count(*) from members), 0)),
    round(avg(pm.value) filter (where pm.user_id is distinct from auth.uid())),
    coalesce(round(sum(pm.value) filter (where pm.user_id = auth.uid())), 0)
  from public.benefits b left join per_member pm on pm.benefit_id = b.id
  where auth.uid() is not null
  group by b.id, b.name, b.sort_order order by 3 desc nulls last, b.sort_order
$$;

-- Functions are executable by everyone by default, so grant access explicitly.
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.my_value(text), public.compare_programs(text, text),
  public.community_members(), public.community_benefits() from public, anon, authenticated;
grant execute on function public.my_value(text), public.compare_programs(text, text),
  public.community_members(), public.community_benefits() to authenticated;
-- The two invoker functions call these as the signed-in user, still under RLS.
grant usage on schema private to authenticated;
grant execute on function private.in_period(date, text), private.mapped_cards(uuid, text, boolean),
  private.program_value(uuid, text, int, text, boolean, boolean) to authenticated;
