-- Pusula: masa (koltuk) rezervasyonu
-- Herkes ad + telefonla gün boyu masa ayırır; geliş saatinden "grace_min" dakika sonra gelmezse masa boşa düşer.

insert into settings(key, value) values ('reservations',
  '{"open": false, "opens_on": null, "days": 7, "grace_min": 30, "first": "09:00", "last": "22:00", "step_min": 30, "max_future": 3,
    "note": "Masan, yazdığın geliş saatinden 30 dakika sonrasına kadar senin için tutulur. Gelemeyeceksen iptal et, başkası otursun."}')
on conflict (key) do nothing;

create table seats (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  zone hall not null,
  x numeric not null, y numeric not null,       -- plan koordinatı (m): x cepheden derinlik, y sağ duvardan
  w numeric not null, h numeric not null,
  face text not null default '+y',             -- oturanın baktığı yön
  tags text[] not null default '{}',
  label text,
  active boolean not null default true,         -- false: bakımda / rezervasyona kapalı
  sort smallint not null default 0,
  created_at timestamptz not null default now()
);

create table seat_reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  seat_id uuid not null references seats(id),
  res_date date not null,
  arrive_at time not null,
  full_name text not null,
  phone text not null,
  member_id uuid references members(id) on delete set null,
  status text not null default 'booked' check (status in ('booked','arrived','no_show','cancelled')),
  source text not null default 'web' check (source in ('web','panel')),
  note text,
  arrived_at timestamptz,
  cancelled_at timestamptz,
  created_by uuid references staff(id),
  created_at timestamptz not null default now()
);
create unique index seat_res_one_per_day on seat_reservations(seat_id, res_date) where status in ('booked','arrived');
create index seat_res_date_idx on seat_reservations(res_date, status);
create index seat_res_phone_idx on seat_reservations(phone, res_date);

alter table seats enable row level security;
alter table seat_reservations enable row level security;
create policy seats_read on seats for select using (is_staff());
create policy seats_write on seats for update using (is_admin()) with check (is_admin());
create policy seat_res_read on seat_reservations for select using (is_staff());
create policy seat_res_insert on seat_reservations for insert with check (is_staff());
create policy seat_res_update on seat_reservations for update using (is_staff()) with check (is_staff());
create policy seat_res_delete on seat_reservations for delete using (is_admin());
create trigger audit_seat_res after insert or update or delete on seat_reservations for each row execute function audit_trg();

-- Yerel saat (İstanbul)
create or replace function local_now() returns timestamp language sql stable as $$ select now() at time zone 'Europe/Istanbul' $$;

-- Süresi geçen (gelmeyen) rezervasyonları düşür
create or replace function seat_res_expire() returns int language plpgsql security definer set search_path = public as $$
declare g int := coalesce((select (value->>'grace_min')::int from settings where key = 'reservations'), 30); n int;
begin
  update seat_reservations set status = 'no_show'
   where status = 'booked' and (res_date + arrive_at + make_interval(mins => g)) < local_now();
  get diagnostics n = row_count; return n;
end $$;

create or replace function seat_res_code() returns text language plpgsql as $$
declare a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text;
begin
  loop
    c := ''; for i in 1..6 loop c := c || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from seat_reservations where code = c);
  end loop; return c;
end $$;

-- Site: tarihler + koltuk haritası (kişisel veri dönmez)
create or replace function site_seat_map(p_date date default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s jsonb := (select value from settings where key = 'reservations');
  today date := local_now()::date; d0 date; d date; days int := coalesce((s->>'days')::int, 7); ds jsonb;
begin
  perform seat_res_expire();
  d0 := greatest(today, coalesce((s->>'opens_on')::date, today));
  select coalesce(jsonb_agg(to_char(g::date, 'YYYY-MM-DD') order by g), '[]') into ds
    from generate_series(d0, today + days - 1, interval '1 day') g;
  d := coalesce(p_date, d0);
  if d < d0 or d > today + days - 1 then d := d0; end if;
  return jsonb_build_object(
    'open', coalesce((s->>'open')::boolean, false), 'opens_on', s->'opens_on', 'dates', ds, 'date', to_char(d, 'YYYY-MM-DD'),
    'first', s->'first', 'last', s->'last', 'step', s->'step_min', 'grace', s->'grace_min', 'note', s->'note',
    'now', to_char(local_now(), 'YYYY-MM-DD"T"HH24:MI'),
    'seats', (select coalesce(jsonb_agg(jsonb_build_object('code', t.code, 'zone', t.zone, 'x', t.x, 'y', t.y, 'w', t.w, 'h', t.h, 'face', t.face, 'tags', t.tags,
              'free', t.active and not exists (select 1 from seat_reservations r where r.seat_id = t.id and r.res_date = d and r.status in ('booked','arrived')),
              'active', t.active) order by t.sort), '[]') from seats t));
end $$;

-- Site: rezervasyon yap
create or replace function web_reserve(p_seat text, p_date date, p_time text, p_name text, p_phone text, p_kvkk boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s jsonb := (select value from settings where key = 'reservations');
  v_phone text := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 10);
  today date := local_now()::date; d0 date; t time; st seats; mid uuid; c text; g int; n int;
begin
  if not coalesce((s->>'open')::boolean, false) then raise exception 'Rezervasyon şu an kapalı'; end if;
  if not p_kvkk then raise exception 'KVKK onayı gerekli'; end if;
  if length(trim(coalesce(p_name,''))) < 3 then raise exception 'Ad soyad gerekli'; end if;
  if length(v_phone) <> 10 or left(v_phone, 1) <> '5' then raise exception 'Cep telefonu 5 ile başlayan 10 hane olmalı'; end if;
  d0 := greatest(today, coalesce((s->>'opens_on')::date, today));
  if p_date is null or p_date < d0 or p_date > today + coalesce((s->>'days')::int, 7) - 1 then raise exception 'Bu tarih için rezervasyon alınmıyor'; end if;
  begin t := p_time::time; exception when others then raise exception 'Geliş saati geçersiz'; end;
  if t < (s->>'first')::time or t > (s->>'last')::time or extract(minute from t)::int % coalesce((s->>'step_min')::int, 30) <> 0 then
    raise exception 'Geliş saati % ile % arasında olmalı', s->>'first', s->>'last'; end if;
  g := coalesce((s->>'grace_min')::int, 30);
  if p_date + t + make_interval(mins => g) <= local_now() then raise exception 'Bu saat geçti, daha ileri bir saat seç'; end if;
  perform seat_res_expire();
  if exists (select 1 from seat_reservations where phone = v_phone and res_date = p_date and status in ('booked','arrived')) then
    raise exception 'Bu numarayla o gün için zaten bir rezervasyon var'; end if;
  select count(*) into n from seat_reservations where phone = v_phone and res_date >= today and status = 'booked';
  if n >= coalesce((s->>'max_future')::int, 3) then raise exception 'Aynı anda en fazla % ileri tarihli rezervasyon yapılabilir', s->>'max_future'; end if;
  select * into st from seats where code = upper(trim(p_seat)) for update;
  if st.id is null or not st.active then raise exception 'Bu masa rezervasyona kapalı'; end if;
  if exists (select 1 from seat_reservations where seat_id = st.id and res_date = p_date and status in ('booked','arrived')) then
    raise exception 'Bu masa az önce doldu, başka bir masa seç'; end if;
  select id into mid from members where phone = v_phone and not is_candidate limit 1;
  c := seat_res_code();
  insert into seat_reservations(code, seat_id, res_date, arrive_at, full_name, phone, member_id)
    values (c, st.id, p_date, t, left(trim(p_name), 80), v_phone, mid);
  if mid is null and not exists (select 1 from leads where phone = v_phone) then
    insert into leads(full_name, phone, interest, source, kvkk_accepted_at) values (left(trim(p_name), 80), v_phone, 'Masa rezervasyonu', 'rezervasyon', now());
  end if;
  return jsonb_build_object('ok', true, 'code', c, 'seat', st.code, 'zone', st.zone, 'date', to_char(p_date, 'YYYY-MM-DD'),
    'time', to_char(t, 'HH24:MI'), 'until', to_char(t + make_interval(mins => g), 'HH24:MI'), 'member', mid is not null);
end $$;

-- Site: rezervasyonu bul / iptal et (kod + telefon)
create or replace function web_reservation(p_code text, p_phone text, p_cancel boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r seat_reservations; v_phone text := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 10); sc text;
begin
  perform seat_res_expire();
  select * into r from seat_reservations where code = upper(trim(p_code)) and phone = v_phone;
  if r.id is null then raise exception 'Bu kod ve telefonla rezervasyon bulunamadı'; end if;
  if p_cancel then
    if r.status <> 'booked' then raise exception 'Bu rezervasyon iptal edilemez'; end if;
    update seat_reservations set status = 'cancelled', cancelled_at = now() where id = r.id returning * into r;
  end if;
  select code into sc from seats where id = r.seat_id;
  return jsonb_build_object('code', r.code, 'seat', sc, 'date', to_char(r.res_date, 'YYYY-MM-DD'), 'time', to_char(r.arrive_at, 'HH24:MI'), 'status', r.status, 'name', split_part(r.full_name, ' ', 1));
end $$;

-- Üye girişinde bugünkü rezervasyonu "geldi" yap
create or replace function seat_res_on_visit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update seat_reservations r set status = 'arrived', arrived_at = now()
   where r.res_date = local_now()::date and r.status = 'booked'
     and (r.member_id = new.member_id or r.phone = (select phone from members where id = new.member_id));
  return new;
end $$;
create trigger visits_seat_res after insert on visits for each row execute function seat_res_on_visit();

grant execute on function site_seat_map(date), web_reserve(text, date, text, text, text, boolean), web_reservation(text, text, boolean) to anon, authenticated;
grant execute on function seat_res_expire() to authenticated;
revoke execute on function seat_res_code() from anon;

select cron.schedule('pusula-seat-res-expire', '*/5 * * * *', 'select public.seat_res_expire()');
insert into seats(code,zone,x,y,w,h,face,tags,sort) values
('O-01','odak',33.150,0.900,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],1),
('O-02','odak',33.150,2.050,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],2),
('O-03','odak',33.150,3.200,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],3),
('O-04','odak',33.150,4.350,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],4),
('O-05','odak',33.150,5.500,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],5),
('O-06','odak',33.150,6.650,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],6),
('O-07','odak',33.150,7.800,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],7),
('O-08','odak',33.150,8.950,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],8),
('O-09','odak',33.150,10.100,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],9),
('O-10','odak',33.150,11.250,0.6,1.1,'+x',array['duvar','kapidan_uzak']::text[],10),
('O-11','odak',23.100,2.600,1.1,0.6,'+y',array['ada']::text[],11),
('O-12','odak',23.100,3.200,1.1,0.6,'-y',array['ada']::text[],12),
('O-13','odak',24.250,2.600,1.1,0.6,'+y',array['ada']::text[],13),
('O-14','odak',24.250,3.200,1.1,0.6,'-y',array['ada']::text[],14),
('O-15','odak',25.400,2.600,1.1,0.6,'+y',array['ada']::text[],15),
('O-16','odak',25.400,3.200,1.1,0.6,'-y',array['ada']::text[],16),
('O-17','odak',26.550,2.600,1.1,0.6,'+y',array['ada','kapidan_uzak']::text[],17),
('O-18','odak',26.550,3.200,1.1,0.6,'-y',array['ada','kapidan_uzak']::text[],18),
('O-19','odak',27.700,2.600,1.1,0.6,'+y',array['ada','kapidan_uzak']::text[],19),
('O-20','odak',27.700,3.200,1.1,0.6,'-y',array['ada','kapidan_uzak']::text[],20),
('O-21','odak',28.850,2.600,1.1,0.6,'+y',array['ada','kapidan_uzak']::text[],21),
('O-22','odak',28.850,3.200,1.1,0.6,'-y',array['ada','kapidan_uzak']::text[],22),
('O-23','odak',24.850,6.750,1.1,0.6,'+y',array['duvar']::text[],23),
('O-24','odak',26.000,6.750,1.1,0.6,'+y',array['duvar']::text[],24),
('O-25','odak',27.150,6.750,1.1,0.6,'+y',array['duvar']::text[],25),
('O-26','odak',28.300,6.750,1.1,0.6,'+y',array['duvar']::text[],26),
('O-27','odak',22.750,7.350,1.1,0.6,'+y',array['sakin']::text[],27),
('O-28','odak',22.750,8.000,1.1,0.6,'-y',array['sakin']::text[],28),
('M-01','meydan',14.700,1.600,0.45,0.45,'+y',array['uzun_masa']::text[],29),
('M-02','meydan',14.700,3.200,0.45,0.45,'-y',array['uzun_masa']::text[],30),
('M-03','meydan',15.700,1.600,0.45,0.45,'+y',array['uzun_masa']::text[],31),
('M-04','meydan',15.700,3.200,0.45,0.45,'-y',array['uzun_masa']::text[],32),
('M-05','meydan',16.700,1.600,0.45,0.45,'+y',array['uzun_masa']::text[],33),
('M-06','meydan',16.700,3.200,0.45,0.45,'-y',array['uzun_masa']::text[],34),
('M-07','meydan',17.700,1.600,0.45,0.45,'+y',array['uzun_masa']::text[],35),
('M-08','meydan',17.700,3.200,0.45,0.45,'-y',array['uzun_masa']::text[],36),
('M-09','meydan',18.700,1.600,0.45,0.45,'+y',array['uzun_masa']::text[],37),
('M-10','meydan',18.700,3.200,0.45,0.45,'-y',array['uzun_masa']::text[],38),
('M-11','meydan',15.700,6.200,0.45,0.45,'+y',array['yuvarlak']::text[],39),
('M-12','meydan',15.700,7.800,0.45,0.45,'-y',array['yuvarlak']::text[],40),
('M-13','meydan',14.900,7.000,0.45,0.45,'+x',array['yuvarlak']::text[],41),
('M-14','meydan',16.500,7.000,0.45,0.45,'-x',array['yuvarlak']::text[],42),
('M-15','meydan',18.500,6.200,0.45,0.45,'+y',array['yuvarlak']::text[],43),
('M-16','meydan',18.500,7.800,0.45,0.45,'-y',array['yuvarlak']::text[],44),
('M-17','meydan',17.700,7.000,0.45,0.45,'+x',array['yuvarlak']::text[],45),
('M-18','meydan',19.300,7.000,0.45,0.45,'-x',array['yuvarlak']::text[],46)
on conflict (code) do nothing;

-- Sonradan: saatler ve SSS
update settings set value = value || '{"first":"08:30","last":"22:30"}' where key = 'reservations';
update faqs set answer = 'Evet. Siteden ya da kasadan gün ve geliş saatini seçip masanı ayırırsın; ad ve telefon yeterli. Geliş saatinden 30 dakika sonra gelmezsen masa başkasına açılır.' where question = 'Masa ayırabilir miyim?';
