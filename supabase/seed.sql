-- Local demo data. Runs on `supabase db reset`, never on `supabase db push`,
-- so these made-up people do not reach a live project.
-- Dates are relative to today so the demo never goes stale.

create temp table demo (n int, id uuid, handle text, name text, airport text, program text, level int, cards text[], trips int, fare int, spend int, savvy numeric);
insert into demo
select row_number() over (), gen_random_uuid(), v.* from (values
('demo','Demo Flier','ATL','DL',2,array['dl-platinum'],11,410,1300,.6),
('atl_weekly','Marcus T.','ATL','DL',4,array['dl-reserve'],38,620,3200,.9),
('msp_nora','Nora','MSP','DL',3,array['dl-reserve'],24,520,2100,.7),
('slc_skier','Jules','SLC','DL',1,array['dl-gold'],9,330,700,.8),
('dtw_dan','Dan W.','DTW','DL',0,array['dl-gold'],5,290,450,.4),
('jfk_priya','Priya','JFK','DL',2,array['dl-reserve'],14,560,900,.2),
('bos_quick','Quick Trip','BOS','DL',0,array[]::text[],6,260,0,.2),
('ord_lena','Lena K.','ORD','UA',3,array['ua-club'],27,580,2600,.8),
('sfo_wei','Wei','SFO','UA',4,array['ua-quest'],35,780,1900,.7),
('den_hikes','Sam','DEN','UA',1,array['ua-explorer'],10,310,900,.8),
('iah_omar','Omar','IAH','UA',2,array['ua-quest'],16,440,1100,.5),
('ewr_tess','Tess','EWR','UA',0,array[]::text[],7,350,0,.1),
('dfw_ray','Ray','DFW','AA',4,array['aa-executive'],36,540,5200,.9),
('clt_moore','A. Moore','CLT','AA',2,array['aa-platinum'],18,390,1800,.7),
('mia_sol','Sol','MIA','AA',1,array['aa-platinum'],11,420,2300,.5),
('phx_gwen','Gwen','PHX','AA',0,array['aa-executive'],5,340,400,.3),
('sea_kai','Kai','SEA','AS',3,array['as-summit'],25,360,2000,.9),
('pdx_robin','Robin','PDX','AS',2,array['as-ascent'],17,290,1000,.9),
('hnl_malia','Malia','HNL','AS',1,array['as-ascent'],12,310,800,.6),
('dal_burt','Burt','DAL','WN',2,array['wn-priority'],30,280,1500,.8),
('mdw_ines','Ines','MDW','WN',1,array['wn-priority'],19,240,900,.6),
('bwi_cole','Cole','BWI','WN',0,array['wn-plus'],8,210,500,.4),
('jfk_dev','Dev','JFK','B6',2,array['b6-plus'],20,370,1400,.8),
('bos_ana','Ana','BOS','B6',1,array['b6-plus'],13,300,900,.7),
('fll_theo','Theo','FLL','B6',0,array['b6-card'],6,240,500,.3)
) v(handle,name,airport,program,level,cards,trips,fare,spend,savvy);

-- Local-only sign-in: demo@ffvalue.test / fly-the-demo
insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
select '00000000-0000-0000-0000-000000000000',id,'authenticated','authenticated',handle||'@ffvalue.test',
  extensions.crypt(case when handle='demo' then 'fly-the-demo' else gen_random_uuid()::text end, extensions.gen_salt('bf')),
  now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('display_name',name),now(),now(),'','','','' from demo;
insert into auth.identities (id,user_id,provider_id,provider,identity_data,last_sign_in_at,created_at,updated_at)
select gen_random_uuid(),id,id::text,'email',jsonb_build_object('sub',id::text,'email',handle||'@ffvalue.test'),now(),now(),now() from demo;

update public.profiles p set handle=d.handle, display_name=d.name, home_airport=d.airport, is_sample=true, is_public=(d.handle<>'demo') from demo d where p.id=d.id;
insert into public.memberships select id,program,level,true from demo;
insert into public.user_cards select id,unnest(cards) from demo;

-- Past trips, spread over the last 12 months, in slightly varied fares and cabins.
insert into public.flights (user_id,program_id,occurred_on,origin,destination,fare_class,amount,card_id)
select d.id,d.program,current_date-(5+(i*350/d.trips)),d.airport,
  (array['LAX','ORD','DEN','MCO','LAS','SAN','AUS','DCA'])[1+(i*3+d.n)%8],
  case when d.level=0 and i%3=0 then 'basic' when i%7=6 and d.level>=2 then 'first' when i%4=3 then 'extra' else 'main' end,
  round(d.fare*(.7+((i*37+d.n*11)%70)/100.0)), d.cards[1]
from demo d, generate_series(0,d.trips-1) i;
insert into public.card_spend (user_id,card_id,occurred_on,category,amount)
select d.id,d.cards[1],current_date-(m*30+6),c.cat,round(d.spend*c.share*(.85+((m*13+d.n*7)%30)/100.0))
from demo d, generate_series(0,11) m,
  (values ('dining',.25),('grocery',.25),('gas',.1),('travel',.1),('other',.3)) c(cat,share)
where d.spend>0;

-- Benefits each person is entitled to, used as eagerly as their "savvy" score.
insert into public.benefit_uses (user_id,program_id,benefit_id,occurred_on,quantity,unit_value)
select x.id,x.program,x.benefit_id,current_date-(20+(x.n*17+length(x.benefit_id)*9)%300),x.qty,b.default_value
from (
  select d.id,d.program,d.n,g.benefit_id,
    least(round(d.savvy*case g.benefit_id
      when 'checked_bag' then d.trips*.8 when 'priority_boarding' then d.trips when 'seat_selection' then d.trips
      when 'legroom_upgrade' then d.trips*.4 when 'first_upgrade' then d.trips*.06*d.level when 'lounge_visit' then d.trips*.9
      when 'companion_ticket' then 1 when 'statement_credit' then 700 when 'inflight_savings' then d.trips*3 else 1 end),
      case when bool_or(g.annual_limit is null) then 1e9 else max(g.annual_limit) end) as qty
  from demo d join public.benefit_grants g on (g.program_id=d.program and g.min_level<=d.level) or g.card_id=any(d.cards)
  group by d.id,d.program,d.n,d.savvy,d.trips,d.level,g.benefit_id
) x join public.benefits b on b.id=x.benefit_id where x.qty>0;

-- The demo account also has redemptions, a side trip on United, and future plans.
insert into public.redemptions (user_id,program_id,occurred_on,description,points_used,cash_price,taxes_paid)
select id,'DL',current_date-88,'ATL to SEA round trip',31000,452,11.2 from demo where handle='demo' union all
select id,'DL',current_date-201,'ATL to CUN one way',18500,214,48 from demo where handle='demo';
insert into public.flights (user_id,program_id,occurred_on,origin,destination,fare_class,amount,card_id)
select id,'UA',current_date-64,'ATL','DEN','main',318,'dl-platinum' from demo where handle='demo';
insert into public.flights (user_id,program_id,occurred_on,origin,destination,fare_class,amount,card_id)
select d.id,'DL',current_date+f.days,'ATL',f.dest,f.cabin,f.amt,'dl-platinum' from demo d,
 (values (24,'SLC','main',388),(61,'JFK','extra',472),(97,'LAX','main',430),(145,'CDG','extra',1480),(230,'BOS','main',296)) f(days,dest,cabin,amt) where handle='demo';
insert into public.card_spend (user_id,card_id,occurred_on,category,amount)
select d.id,'dl-platinum',current_date+m*30,c.cat,c.amt from demo d,generate_series(1,6) m,(values ('dining',400),('other',650)) c(cat,amt) where handle='demo';
insert into public.benefit_uses (user_id,program_id,benefit_id,occurred_on,quantity,unit_value)
select d.id,'DL',b.b,current_date+b.days,b.q,b.v from demo d,(values ('companion_ticket',97,1,310),('checked_bag',145,4,40),('statement_credit',60,240,1)) b(b,days,q,v) where handle='demo';
