-- Reference data (checked 30 December 2026)
-- This is a migration rather than seed.sql because the live site needs it too.
-- When a program changes its rules, add a new migration; do not edit this one.
-- confidence: issuer = the bank's or airline's own page; secondary = news or review
-- sites; estimate = sources conflict or are missing.

insert into public.programs values
('DL','Delta','SkyMiles','miles',1.2,'MQDs','Delta Main Basic earns no miles.',1),
('UA','United','MileagePlus','miles',1.2,'PQPs','Since April 2026 United cardholders earn far more per dollar than other members. United also requires 4 flights a year for status, which is not modeled.',2),
('AA','American','AAdvantage','miles',1.5,'Loyalty Points','Basic economy earns no miles.',3),
('AS','Alaska / Hawaiian','Atmos Rewards','points',1.5,'status points','Modeled on the 5-points-per-dollar option. Distance-based earning can be worth more on long, cheap flights.',4),
('WN','Southwest','Rapid Rewards','points',1.25,'TQPs','Earning rates and tiers change on January 1, 2027. Future flights use the new rates.',5),
('B6','JetBlue','TrueBlue','points',1.35,'tiles','Assumes booking direct with JetBlue.',6);

insert into public.program_tiers values
('DL',0,'Member',0),('DL',1,'Silver Medallion',5000),('DL',2,'Gold Medallion',10000),('DL',3,'Platinum Medallion',15000),('DL',4,'Diamond Medallion',28000),
('UA',0,'Member',0),('UA',1,'Premier Silver',6000),('UA',2,'Premier Gold',12000),('UA',3,'Premier Platinum',18000),('UA',4,'Premier 1K',28000),
('AA',0,'Member',0),('AA',1,'Gold',40000),('AA',2,'Platinum',75000),('AA',3,'Platinum Pro',125000),('AA',4,'Executive Platinum',200000),
('AS',0,'Member',0),('AS',1,'Silver',20000),('AS',2,'Gold',40000),('AS',3,'Platinum',80000),('AS',4,'Titanium',135000),
('WN',0,'Member',0),('WN',1,'A-List (Silver from 2027)',35000),('WN',2,'A-List Preferred (Gold from 2027)',70000),('WN',4,'Platinum (from 2027)',140000),
('B6',0,'Member',0),('B6',1,'Mosaic 1',50),('B6',2,'Mosaic 2',100),('B6',3,'Mosaic 3',150),('B6',4,'Mosaic 4',250);

insert into public.fare_rates
(program_id,fare_class,effective_from,fare_name,points_per_dollar,points_per_dollar_with_card,elite_bonus_applies,qualifying_per_dollar) values
('DL','basic','2000-01-01','Delta Main Basic',0,0,false,0),('DL','main','2000-01-01','Delta Main',5,5,true,1),('DL','extra','2000-01-01','Delta Comfort / Premium Select',5,5,true,1),('DL','first','2000-01-01','Delta First / One',5,5,true,1),
('UA','basic','2000-01-01','Basic Economy',5,5,true,1),('UA','main','2000-01-01','Economy',5,5,true,1),('UA','extra','2000-01-01','Economy Plus / Premium Plus',5,5,true,1),('UA','first','2000-01-01','First / Polaris',5,5,true,1),
('UA','basic','2026-04-02','Basic Economy',0,3,true,1),('UA','main','2026-04-02','Economy',3,6,true,1),('UA','extra','2026-04-02','Economy Plus / Premium Plus',5,8,true,1),('UA','first','2026-04-02','First / Polaris',7,10,true,1),
('AA','basic','2000-01-01','Basic Economy',0,0,false,0),('AA','main','2000-01-01','Main Cabin',5,5,true,5),('AA','extra','2000-01-01','Main Cabin Extra / Premium Economy',5,5,true,5),('AA','first','2000-01-01','First / Business',5,5,true,5),
('AS','basic','2000-01-01','Saver',1.5,1.5,true,1.5),('AS','basic','2026-08-01','Saver',0,0,false,0),('AS','main','2000-01-01','Main',5,5,true,5),('AS','extra','2000-01-01','Premium Class',5,5,true,5),('AS','first','2000-01-01','First',5,5,true,5),
('WN','basic','2000-01-01','Basic',2,2,true,2),('WN','main','2000-01-01','Choice',6,6,true,6),('WN','extra','2000-01-01','Choice Preferred',10,10,true,10),('WN','first','2000-01-01','Choice Extra',14,14,true,14),
('WN','extra','2027-01-01','Choice Preferred',8,8,true,8),('WN','first','2027-01-01','Choice Extra',10,10,true,10),
('B6','basic','2000-01-01','Blue Basic',2,2,true,.01),('B6','main','2000-01-01','Blue',6,6,true,.01),('B6','extra','2000-01-01','EvenMore',6,6,true,.01),('B6','first','2000-01-01','Mint',6,6,true,.01);

insert into public.tier_bonuses (program_id,level,effective_from,bonus_per_dollar,bonus_pct) values
('DL',0,'2000-01-01',0,0),('DL',1,'2000-01-01',2,0),('DL',2,'2000-01-01',3,0),('DL',3,'2000-01-01',4,0),('DL',4,'2000-01-01',6,0),
('UA',0,'2000-01-01',0,0),('UA',1,'2000-01-01',2,0),('UA',2,'2000-01-01',3,0),('UA',3,'2000-01-01',4,0),('UA',4,'2000-01-01',6,0),
('AA',0,'2000-01-01',0,0),('AA',1,'2000-01-01',2,0),('AA',2,'2000-01-01',3,0),('AA',3,'2000-01-01',4,0),('AA',4,'2000-01-01',6,0),
('AS',0,'2000-01-01',0,0),('AS',1,'2000-01-01',0,.25),('AS',2,'2000-01-01',0,.5),('AS',3,'2000-01-01',0,1),('AS',4,'2000-01-01',0,1.5),
('WN',0,'2000-01-01',0,0),('WN',1,'2000-01-01',0,.25),('WN',2,'2000-01-01',0,1),('WN',4,'2000-01-01',0,1),
('WN',1,'2027-01-01',0,.4),('WN',2,'2027-01-01',0,.6),('WN',4,'2027-01-01',0,1.2),
('B6',0,'2000-01-01',0,0),('B6',1,'2000-01-01',3,0),('B6',2,'2000-01-01',3,0),('B6',3,'2000-01-01',3,0),('B6',4,'2000-01-01',3,0),
('B6',3,'2026-02-01',4,0),('B6',4,'2026-02-01',5,0);

insert into public.credit_cards values
('dl-gold','DL','Delta SkyMiles Gold',1,150,0,0,0,'issuer','https://www.delta.com/us/en/skymiles/airline-credit-cards/american-express-personal-cards'),
('dl-platinum','DL','Delta SkyMiles Platinum',2,350,0,.05,2500,'issuer','https://www.delta.com/us/en/skymiles/airline-credit-cards/american-express-personal-cards'),
('dl-reserve','DL','Delta SkyMiles Reserve',3,650,0,.1,2500,'issuer','https://www.delta.com/us/en/skymiles/airline-credit-cards/american-express-personal-cards'),
('ua-explorer','UA','United Explorer',1,150,0,.05,0,'issuer','https://creditcards.chase.com/travel-credit-cards/united/united-explorer'),
('ua-quest','UA','United Quest',2,350,0,.05,1000,'issuer','https://creditcards.chase.com/travel-credit-cards/united/united-quest'),
('ua-club','UA','United Club',3,695,0,.0667,1500,'issuer','https://creditcards.chase.com/travel-credit-cards/united/club-infinite'),
('aa-platinum','AA','AAdvantage Platinum Select',1,99,0,1,0,'secondary','https://www.nerdwallet.com/credit-cards/news/american-airlines-revamps-platinum-select-card'),
('aa-executive','AA','AAdvantage Executive',3,695,0,1,0,'secondary','https://thriftytraveler.com/news/credit-card/citi-aadvantage-executive-card-update-2026/'),
('as-ascent','AS','Atmos Rewards Ascent',1,95,0,.3333,0,'estimate','https://awardfares.com/blog/atmos-rewards-guide/'),
('as-summit','AS','Atmos Rewards Summit',3,395,0,.5,10000,'estimate','https://awardfares.com/blog/atmos-rewards-guide/'),
('wn-plus','WN','Rapid Rewards Plus',1,99,3000,.5,0,'secondary','https://awardwallet.com/airlines/southwest-rapid-rewards/earn-southwest-rapid-rewards-points'),
('wn-priority','WN','Rapid Rewards Priority',2,229,7500,.5,0,'issuer','https://creditcards.chase.com/travel-credit-cards/southwest/priority'),
('b6-card','B6','JetBlue Card',1,0,0,.001,0,'secondary','https://finbedrock.ai/credit-cards/best/airline/'),
('b6-plus','B6','JetBlue Plus',2,99,5000,.001,0,'secondary','https://upgradedpoints.com/credit-cards/reviews/jetblue-plus-barclaycard/');

insert into public.card_rates
select id, c.category, c.rate from (values
('dl-gold',2,2,2,1,1,1),('dl-platinum',3,2,1,1,3,1),('dl-reserve',3,1,1,1,1,1),
('ua-explorer',3,2,1,1,2,1),('ua-quest',4,2,1,1,2,1),('ua-club',5,2,1,1,2,1),
('aa-platinum',2,2,1,2,1,1),('aa-executive',4,1,1,1,1,1),
('as-ascent',3,1,1,2,1,1),('as-summit',3,3,1,1,1,1),
('wn-plus',2,1,2,2,1,1),('wn-priority',4,2,1,2,1,1),
('b6-card',3,2,2,1,1,1),('b6-plus',6,2,2,1,1,1)
) v(id,airline,dining,grocery,gas,travel,other)
cross join lateral (values ('airline',airline),('dining',dining),('grocery',grocery),('gas',gas),('travel',travel),('other',other)) c(category,rate);

-- Dollar values below are FF Value's own starting estimates. Users can change them.
insert into public.benefits values
('checked_bag','Free checked bag','bag, each way',40,'A bag you would otherwise have paid to check.',1),
('lounge_visit','Lounge visit','visit',40,'What the food, drinks and quiet were worth to you, not the walk-up price.',2),
('first_upgrade','Upgrade to first class','flight',120,'A complimentary upgrade. Use what you would have paid for it.',3),
('legroom_upgrade','Extra-legroom seat','flight',45,'A better economy seat at no extra cost.',4),
('seat_selection','Free seat choice','flight',20,'Picking a seat that others pay to pick.',5),
('priority_boarding','Priority boarding','flight',8,'Boarding early enough to find bin space.',6),
('companion_ticket','Companion ticket','ticket',250,'The fare you saved, after the taxes and fees you still paid.',7),
('statement_credit','Card credits used','dollar',1,'Only count credits spent on things you would have bought anyway.',8),
('inflight_savings','In-flight savings','dollar',1,'Money back or discounts on food, drinks and Wi-Fi.',9),
('trusted_traveler','TSA PreCheck / Global Entry','year',25,'The application fee credit, spread over its life.',10);

insert into public.benefit_grants (benefit_id,program_id,min_level)
select 'checked_bag',id,1 from public.programs union all
select 'priority_boarding',id,1 from public.programs union all
select 'seat_selection',id,1 from public.programs union all
select 'legroom_upgrade',id,case id when 'AA' then 2 else 1 end from public.programs union all
select 'first_upgrade',id,1 from public.programs where id in ('DL','UA','AA','AS');

insert into public.benefit_grants (benefit_id,card_id,annual_limit) values
('checked_bag','dl-gold',null),('checked_bag','dl-platinum',null),('checked_bag','dl-reserve',null),('checked_bag','ua-explorer',null),('checked_bag','ua-quest',null),('checked_bag','ua-club',null),('checked_bag','aa-platinum',null),('checked_bag','aa-executive',null),('checked_bag','as-ascent',null),('checked_bag','as-summit',null),('checked_bag','wn-plus',null),('checked_bag','wn-priority',null),('checked_bag','b6-plus',null),
('priority_boarding','dl-gold',null),('priority_boarding','dl-platinum',null),('priority_boarding','dl-reserve',null),('priority_boarding','ua-explorer',null),('priority_boarding','ua-quest',null),('priority_boarding','ua-club',null),('priority_boarding','aa-platinum',null),('priority_boarding','aa-executive',null),('priority_boarding','as-ascent',null),('priority_boarding','as-summit',null),('priority_boarding','wn-priority',null),
('seat_selection','wn-priority',null),('legroom_upgrade','wn-priority',null),
('lounge_visit','dl-reserve',15),('lounge_visit','ua-explorer',2),('lounge_visit','ua-club',null),('lounge_visit','aa-executive',null),('lounge_visit','as-summit',8),
('companion_ticket','dl-platinum',1),('companion_ticket','dl-reserve',1),('companion_ticket','as-ascent',1),('companion_ticket','as-summit',1),
('statement_credit','dl-gold',420),('statement_credit','dl-platinum',390),('statement_credit','dl-reserve',560),('statement_credit','ua-explorer',530),('statement_credit','ua-quest',860),('statement_credit','ua-club',890),('statement_credit','aa-executive',1020),('statement_credit','wn-priority',120),('statement_credit','b6-plus',100),
('inflight_savings','dl-gold',null),('inflight_savings','ua-explorer',null),('inflight_savings','aa-executive',100),('inflight_savings','wn-priority',null),('inflight_savings','b6-plus',null),
('trusted_traveler','dl-platinum',1),('trusted_traveler','dl-reserve',1),('trusted_traveler','ua-explorer',1),('trusted_traveler','ua-quest',1),('trusted_traveler','ua-club',1),('trusted_traveler','aa-executive',1);
