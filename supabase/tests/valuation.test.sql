-- Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(37);

insert into auth.users (instance_id,id,aud,role,email) values
('00000000-0000-0000-0000-000000000000','aaaaaaaa-0000-0000-0000-000000000001','authenticated','authenticated','a@t.test'),
('00000000-0000-0000-0000-000000000000','bbbbbbbb-0000-0000-0000-000000000002','authenticated','authenticated','b@t.test');
select is((select count(*)::int from public.profiles where id in ('aaaaaaaa-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000002')),2,'signup trigger creates profiles');

-- Sign in as A
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}',true);
insert into public.memberships (program_id,level,is_primary) values ('DL',2,true);
insert into public.user_cards (card_id) values ('dl-platinum');
insert into public.flights (program_id,occurred_on,origin,destination,fare_class,amount,card_id) values
('DL',current_date-10,'ATL','LAX','main',1000,'dl-platinum'),
('DL',current_date-10,'ATL','LAX','basic',100,null);
insert into public.card_spend (card_id,occurred_on,category,amount) values ('dl-platinum',current_date-5,'dining',500);
insert into public.benefit_uses (program_id,benefit_id,occurred_on,quantity,unit_value) values
('DL','companion_ticket',current_date-3,1,300),('DL','checked_bag',current_date-3,2,40);

-- By hand: 1000 x (5+3) = 8000 flight miles, basic earns 0.
-- Card: 1000 x 3 + 500 x 2 = 4000. 12000 x 1.2c = $144. + $380 perks - $350 fee = $174.
select is((select flight_points from public.my_value() where program_id='DL'),8000::numeric,'flight miles include elite bonus; basic earns none');
select is((select card_points from public.my_value() where program_id='DL'),4000::numeric,'card miles on the ticket and on dining');
select is((select net_value from public.my_value() where program_id='DL'),174.00,'net value matches the hand calculation');
select is((select net_value from public.compare_programs() where program_id='DL'),174.00,'own program gives the same answer in the comparison');

-- American: Platinum Select. 1000x8=8000; 1000x2+500x2=3000; x1.5c = 165; bags 80, no companion; fee 99 => 146
select is((select net_value from public.compare_programs() where program_id='AA'),146.00,'AA replay: no companion ticket, cheaper card');
-- Alaska: Ascent. 1000x5x1.5=7500; 3000+500=3500; x1.5c = 165; companion 300 + bags 80; fee 95 => 450
select is((select net_value from public.compare_programs() where program_id='AS'),450.00,'Alaska replay: companion ticket counts');
-- JetBlue: Plus. 1000x9 + 100x5 = 9500; 6000+1000+5000 anniversary = 12000; x1.35c = 290.25; bags 80; fee 99 => 271.25
select is((select net_value from public.compare_programs() where program_id='B6'),271.25,'JetBlue replay: anniversary points count');
select is((select tier_name from public.compare_programs('past','earned') where program_id='DL'),'Member','earned status is lower than matched status');
select is((select tier_name from public.compare_programs('past','matched') where program_id='UA'),'Premier Gold','matched status finds the equivalent tier');
select is((select count(*)::int from public.compare_programs()),6,'all six programs are compared');

-- Personal valuation and posted points
insert into public.user_valuations (program_id,cents_per_point) values ('DL',2);
select is((select points_value from public.my_value() where program_id='DL'),240.00,'personal cents-per-point is used');
select is((select points_value from public.community_members() where is_me),144.00,'community ignores personal valuations');
update public.flights set points_posted=9000 where fare_class='main';
select is((select flight_points from public.my_value() where program_id='DL'),9000::numeric,'posted miles replace the estimate');
select is((select flight_points from public.compare_programs() where program_id='AA'),8000::numeric,'posted miles do not leak into other programs');

-- Periods
insert into public.flights (program_id,occurred_on,origin,destination,fare_class,amount) values ('DL',current_date+30,'ATL','JFK','main',200),('DL',current_date-400,'ATL','JFK','main',9999);
select is((select flight_spend from public.my_value('future') where program_id='DL'),200::numeric,'future only counts upcoming flights');
select is((select flight_spend from public.my_value('past') where program_id='DL'),1100::numeric,'past ignores future and old flights');

-- Rates change by travel date
select is((select points_per_dollar from public.fare_rates where program_id='WN' and fare_class='first' and effective_from<='2027-03-01' order by effective_from desc limit 1),10::numeric,'Southwest 2027 rate applies to 2027 travel');
select is((select points_per_dollar from public.fare_rates where program_id='WN' and fare_class='first' and effective_from<='2026-12-01' order by effective_from desc limit 1),14::numeric,'Southwest 2026 rate applies to 2026 travel');

-- Guard rails
select throws_ok($$insert into public.card_spend (card_id,occurred_on,category,amount) values ('ua-club',current_date,'other',5)$$,'23503',null,'cannot spend on a card you have not added');
select throws_ok($$insert into public.flights (user_id,program_id,occurred_on,origin,destination,fare_class,amount) values ('bbbbbbbb-0000-0000-0000-000000000002','DL',current_date,'ATL','JFK','main',5)$$,'42501',null,'cannot insert rows for someone else');
select throws_ok($$update public.profiles set is_sample=true$$,'42501',null,'cannot change is_sample');
select throws_ok($$update public.programs set cents_per_point=9$$,'42501',null,'reference data is read-only');

-- Switch to B: A is private
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}',true);
select is((select count(*)::int from public.flights),0,'B cannot see A''s flights');
select is((select count(*)::int from public.profiles),1,'B sees only their own profile');
select is((select net_value from private.program_value('aaaaaaaa-0000-0000-0000-000000000001','DL',2,'past',false,false)),0.00,'RLS holds even when calling the engine with A''s id');
select is((select count(*)::int from public.community_members() where program_id='DL' and total_spend=1600),0,'private members are not on the board');

-- A opts in
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}',true);
update public.profiles set is_public=true;
select set_config('request.jwt.claims','{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}',true);
select is((select count(*)::int from public.community_members() where program_id='DL' and total_spend=1600),1,'opting in adds A to the board');
select is((select count(*)::int from public.flights),0,'opting in still does not expose A''s flights');

-- A deletes their account; B keeps theirs
insert into public.flights (program_id,occurred_on,origin,destination,fare_class,amount) values ('UA',current_date,'SFO','ORD','main',300);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}',true);
insert into public.redemptions (program_id,occurred_on,description,points_used,cash_price) values ('DL',current_date,'Test',1000,20);
select lives_ok('select public.delete_account()','a member with cards and activity can delete their account');
select throws_ok($$insert into public.memberships (program_id) values ('UA')$$,'23503',null,'a leftover session cannot write after deletion');
reset role;
select is((select count(*)::int from auth.users where id='aaaaaaaa-0000-0000-0000-000000000001'),0,'the sign-in is gone');
select is((select count(*)::int from (
  select id as u from public.profiles union all select user_id from public.memberships union all select user_id from public.user_cards
  union all select user_id from public.user_valuations union all select user_id from public.flights union all select user_id from public.card_spend
  union all select user_id from public.redemptions union all select user_id from public.benefit_uses) x
  where u='aaaaaaaa-0000-0000-0000-000000000001'),0,'every row they owned is gone');
select is((select count(*)::int from public.flights where user_id='bbbbbbbb-0000-0000-0000-000000000002'),1,'other members keep their data');

-- Signed-out visitors
set local role anon;
select throws_ok('select public.delete_account()','42501',null,'signed-out visitors cannot call delete_account');
select throws_ok('select * from public.flights','42501',null,'signed-out visitors cannot read flights');
select throws_ok('select * from public.community_members()','42501',null,'signed-out visitors cannot call the community function');
select * from finish();
rollback;
