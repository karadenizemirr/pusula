-- Kapsül çalışma odaları (3 × 15 m², 1–2 kişilik) + çok odalı saatlik rezervasyon
create extension if not exists btree_gist with schema extensions;

create table if not exists rooms (
  code text primary key,
  name text not null,
  kind text not null check (kind in ('rota','kapsul')),
  capacity int not null check (capacity between 1 and 12),
  area_m2 numeric(5,1),
  package_code text not null references packages(code) on update cascade,
  features text[] not null default '{}',
  active boolean not null default true,
  web_visible boolean not null default true,
  sort int not null default 0
);
alter table rooms enable row level security;
create policy rooms_read on rooms for select to authenticated using (is_staff());
create policy rooms_write on rooms for all to authenticated using (is_admin()) with check (is_admin());
create trigger rooms_audit after insert or update or delete on rooms for each row execute function audit_trg();

insert into packages(code,name,kind,price,member_price,duration_days,freeze_days,discountable,max_installments,on_sale,sort)
values ('kapsul_saat','Kapsül oda','room_hourly',120,80,null,0,false,1,true,8)
on conflict (code) do nothing;

insert into rooms(code,name,kind,capacity,area_m2,package_code,features,sort) values
  ('K1','Kapsül 1','kapsul',2,15,'kapsul_saat','{"Kapalı ve sessiz","2 kişilik masa","Yazı tahtası","Priz + USB","Ayarlı ışık"}',1),
  ('K2','Kapsül 2','kapsul',2,15,'kapsul_saat','{"Kapalı ve sessiz","2 kişilik masa","Yazı tahtası","Priz + USB","Ayarlı ışık"}',2),
  ('K3','Kapsül 3','kapsul',2,15,'kapsul_saat','{"Kapalı ve sessiz","2 kişilik masa","Yazı tahtası","Priz + USB","Ayarlı ışık"}',3),
  ('R1','Rota 1','rota',6,13.6,'rota_saat','{"6 kişilik masa","Yazı tahtası","Priz kutusu"}',4),
  ('R2','Rota 2','rota',6,13.6,'rota_saat','{"6 kişilik masa","Yazı tahtası","Priz kutusu"}',5)
on conflict (code) do nothing;

alter table room_bookings
  add column if not exists room_code text references rooms(code) on update cascade,
  add column if not exists phone text,
  add column if not exists guests int not null default 1 check (guests between 1 and 12),
  add column if not exists source text not null default 'panel' check (source in ('web','panel')),
  add column if not exists code text,
  add column if not exists note text,
  add column if not exists payment payment_method,
  add column if not exists paid_at timestamptz,
  add column if not exists paid_by uuid references staff(id);
update room_bookings set room_code = 'R1' where room_code is null;
alter table room_bookings alter column room_code set not null;
create unique index if not exists room_bookings_code_idx on room_bookings(code) where code is not null;
create index if not exists room_bookings_starts_idx on room_bookings(starts_at);

-- Aynı odada çakışan aktif rezervasyon olamaz
alter table room_bookings add constraint room_bookings_no_overlap
  exclude using gist (room_code with =, tstzrange(starts_at, ends_at) with &&) where (status in ('booked','arrived'));

-- Ücretli rezervasyonda ödeme alındıysa kasaya girer
alter table room_bookings add constraint room_bookings_paid_ck check ((paid_at is null) = (payment is null));

-- Saatlik fiyat: üye fiyatı aktif üyelikte geçerli
create or replace function room_unit_price(p_room text, p_member uuid) returns numeric
language plpgsql stable security definer set search_path = public as $$
declare pk packages%rowtype; v_member boolean := false;
begin
  select p.* into pk from rooms r join packages p on p.code = r.package_code where r.code = p_room;
  if not found then raise exception 'Oda bulunamadı'; end if;
  if p_member is not null then
    select exists (select 1 from memberships ms join packages x on x.id = ms.package_id
      where ms.member_id = p_member and x.kind in ('membership','combo') and ms.status = 'active' and ms.ends_on >= today_tr()) into v_member;
  end if;
  return case when v_member and pk.member_price is not null then pk.member_price else pk.price end;
end $$;
revoke execute on function room_unit_price(text, uuid) from public, anon;

-- Panel: oda rezervasyonu oluştur
create or replace function book_room(p_room text, p_start timestamptz, p_hours int, p_member uuid, p_name text, p_phone text,
  p_guests int default 1, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r rooms%rowtype; v_unit numeric; v_id uuid; v_code text; v_phone text := nullif(right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 10), '');
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  select * into r from rooms where code = p_room and active;
  if not found then raise exception 'Oda bulunamadı'; end if;
  if p_hours is null or p_hours < 1 or p_hours > 8 then raise exception 'Süre 1–8 saat olmalı'; end if;
  if coalesce(p_guests,1) > r.capacity then raise exception '% en çok % kişilik', r.name, r.capacity; end if;
  if p_member is null and length(trim(coalesce(p_name,''))) < 2 then raise exception 'Üye seçin ya da ad yazın'; end if;
  if v_phone is not null and length(v_phone) <> 10 then raise exception 'Telefon 10 haneli olmalı'; end if;
  if p_member is null and v_phone is not null then select id into p_member from members where phone = v_phone limit 1; end if;
  v_unit := room_unit_price(p_room, p_member);
  v_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
  begin
    insert into room_bookings(room_code, member_id, contact_name, phone, guests, starts_at, ends_at, price, source, code, note, created_by)
    values (p_room, p_member, nullif(trim(p_name),''), v_phone, coalesce(p_guests,1), p_start, p_start + make_interval(hours => p_hours),
      v_unit * p_hours, 'panel', v_code, nullif(trim(p_note),''), auth.uid()) returning id into v_id;
  exception when exclusion_violation then raise exception '% bu saat aralığında dolu', r.name;
  end;
  return jsonb_build_object('id', v_id, 'code', v_code, 'price', v_unit * p_hours, 'unit', v_unit);
end $$;
revoke execute on function book_room(text, timestamptz, int, uuid, text, text, int, text) from public, anon;
grant execute on function book_room(text, timestamptz, int, uuid, text, text, int, text) to authenticated;

-- Panel: ödeme al (kasaya girer)
create or replace function pay_room_booking(p_id uuid, p_method payment_method, p_pos text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b room_bookings%rowtype;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  select * into b from room_bookings where id = p_id for update;
  if not found then raise exception 'Rezervasyon bulunamadı'; end if;
  if b.paid_at is not null then raise exception 'Bu rezervasyonun ödemesi zaten alındı'; end if;
  if b.status = 'cancelled' then raise exception 'İptal edilmiş rezervasyon'; end if;
  if p_method = 'card' and coalesce(trim(p_pos),'') = '' then raise exception 'Kartla ödemede POS fiş numarası gerekli'; end if;
  update room_bookings set payment = p_method, paid_at = now(), paid_by = auth.uid(), pos_receipt_no = nullif(trim(p_pos),''),
    status = case when status = 'booked' then 'arrived' else status end where id = p_id;
  return jsonb_build_object('ok', true, 'price', b.price);
end $$;
revoke execute on function pay_room_booking(uuid, payment_method, text) from public, anon;
grant execute on function pay_room_booking(uuid, payment_method, text) to authenticated;

-- Kasa özeti: oda gelirleri 'oda' kaynağı olarak eklenir
create or replace function cash_summary(p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  with
  pk as (
    select ms.payment as m, ms.total as amt, p.kind from memberships ms join packages p on p.id = ms.package_id
    where ms.created_at >= p_from and ms.created_at < p_to and not exists (select 1 from payment_plans pp where pp.membership_id = ms.id)),
  pl as (select paid_method as m, amount as amt from payment_plans where paid_at >= p_from and paid_at < p_to),
  ad as (select payment as m, total as amt from sales where status = 'completed' and created_at >= p_from and created_at < p_to),
  rf as (select refund_method as m, refund_amount as amt from memberships where refunded_at >= p_from and refunded_at < p_to and refund_amount > 0),
  od as (select payment as m, price as amt from room_bookings where paid_at >= p_from and paid_at < p_to and status <> 'cancelled'),
  lines as (
    select 'paket' as src, m, amt from pk where kind <> 'single_entry'
    union all select 'tek_giris', m, amt from pk where kind = 'single_entry'
    union all select 'taksit', m, amt from pl
    union all select 'adisyon', m, amt from ad
    union all select 'oda', m, amt from od
    union all select 'iade', m, -amt from rf)
  select jsonb_build_object(
    'by_method', coalesce((select jsonb_object_agg(m, s) from (select m, sum(amt) s from lines group by m) x), '{}'),
    'by_source', coalesce((select jsonb_object_agg(src, jsonb_build_object('sum', s, 'n', n)) from (select src, sum(amt) s, count(*) n from lines group by src) y), '{}'),
    'total', coalesce((select sum(amt) from lines), 0),
    'voided', (select count(*) from sales where status = 'voided' and voided_at >= p_from and voided_at < p_to),
    'visits', (select count(*) from visits where checked_in_at >= p_from and checked_in_at < p_to)
  ) into r;
  return r;
end $$;

-- Site: odalar ve seçilen günün dolu saatleri
create or replace function site_rooms(p_date date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s jsonb := coalesce((select value from settings where key = 'reservations'), '{}'); v_now timestamp := local_now();
  v_date date := coalesce(p_date, (local_now())::date);
begin
  return jsonb_build_object(
    'open', coalesce((s->>'open')::boolean, false), 'opens_on', s->>'opens_on',
    'date', v_date, 'now', to_char(v_now, 'YYYY-MM-DD"T"HH24:MI'), 'days', coalesce((s->>'days')::int, 7),
    'first', 9, 'last', 23, 'max_hours', 4,
    'rooms', coalesce((select jsonb_agg(jsonb_build_object(
      'code', r.code, 'name', r.name, 'kind', r.kind, 'capacity', r.capacity, 'area', r.area_m2, 'features', r.features,
      'price', p.price, 'member_price', p.member_price,
      'busy', coalesce((select jsonb_agg(jsonb_build_object(
          'from', extract(hour from b.starts_at at time zone 'Europe/Istanbul')::int,
          'to', extract(hour from b.starts_at at time zone 'Europe/Istanbul')::int + ceil(extract(epoch from (b.ends_at - b.starts_at)) / 3600)::int))
        from room_bookings b where b.room_code = r.code and b.status in ('booked','arrived')
          and (b.starts_at at time zone 'Europe/Istanbul')::date = v_date), '[]'::jsonb)
    ) order by r.sort) from rooms r join packages p on p.code = r.package_code where r.active and r.web_visible), '[]'::jsonb));
end $$;
grant execute on function site_rooms(date) to anon, authenticated;

-- Site: oda rezervasyonu (ödeme gelişte kasada)
create or replace function web_book_room(p_room text, p_date date, p_hour int, p_hours int, p_name text, p_phone text,
  p_guests int default 1, p_kvkk boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s jsonb := coalesce((select value from settings where key = 'reservations'), '{}'); r rooms%rowtype;
  v_phone text := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 10); v_member uuid; v_unit numeric;
  v_start timestamptz; v_code text; v_open_count int;
begin
  if not coalesce((s->>'open')::boolean, false) then raise exception 'Online rezervasyon açılışla birlikte başlayacak'; end if;
  if not p_kvkk then raise exception 'KVKK onayı gerekli'; end if;
  if length(trim(coalesce(p_name,''))) < 3 then raise exception 'Ad soyad gerekli'; end if;
  if length(v_phone) <> 10 then raise exception 'Telefon 10 haneli olmalı'; end if;
  select * into r from rooms where code = p_room and active and web_visible;
  if not found then raise exception 'Oda bulunamadı'; end if;
  if coalesce(p_guests,1) < 1 or p_guests > r.capacity then raise exception '% en çok % kişilik', r.name, r.capacity; end if;
  if p_hours is null or p_hours < 1 or p_hours > 4 then raise exception 'Online rezervasyon 1–4 saat arası'; end if;
  if p_hour < 9 or p_hour + p_hours > 23 then raise exception 'Oda 09.00–23.00 arası kiralanır'; end if;
  if p_date < (local_now())::date or p_date > (local_now())::date + coalesce((s->>'days')::int, 7) then raise exception 'Bu tarih için rezervasyon yapılamaz'; end if;
  v_start := (p_date + make_time(p_hour, 0, 0)) at time zone 'Europe/Istanbul';
  if v_start < now() then raise exception 'Geçmiş bir saat seçtin'; end if;
  select count(*) into v_open_count from room_bookings where phone = v_phone and status = 'booked' and starts_at > now();
  if v_open_count >= 3 then raise exception 'Aynı telefonla en çok 3 açık oda rezervasyonu yapılabilir'; end if;
  select id into v_member from members where phone = v_phone limit 1;
  v_unit := room_unit_price(p_room, v_member);
  v_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
  begin
    insert into room_bookings(room_code, member_id, contact_name, phone, guests, starts_at, ends_at, price, source, code)
    values (p_room, v_member, left(trim(p_name), 80), v_phone, coalesce(p_guests,1), v_start, v_start + make_interval(hours => p_hours),
      v_unit * p_hours, 'web', v_code);
  exception when exclusion_violation then raise exception 'Bu saatlerde % dolu, başka saat seç', r.name;
  end;
  if v_member is null then
    insert into leads(full_name, phone, interest, source, kvkk_accepted_at) values (left(trim(p_name), 80), v_phone, 'Oda rezervasyonu: ' || r.name, 'rezervasyon', now());
  end if;
  insert into web_events(kind, path, ref) values ('reservation', '/rezervasyon/oda', r.code);
  return jsonb_build_object('ok', true, 'code', v_code, 'room', r.name, 'price', v_unit * p_hours, 'member_price', v_member is not null and v_unit < (select price from packages where code = r.package_code));
end $$;
grant execute on function web_book_room(text, date, int, int, text, text, int, boolean) to anon, authenticated;

-- Site: kodla rezervasyon sorgula / iptal et
create or replace function web_room_booking(p_code text, p_phone text, p_cancel boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b room_bookings%rowtype; v_phone text := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 10);
begin
  select * into b from room_bookings where code = upper(trim(p_code)) and phone = v_phone;
  if not found then raise exception 'Bu kod ve telefonla rezervasyon bulunamadı'; end if;
  if p_cancel then
    if b.status <> 'booked' or b.starts_at < now() then raise exception 'Bu rezervasyon artık iptal edilemez'; end if;
    update room_bookings set status = 'cancelled' where id = b.id; b.status := 'cancelled';
  end if;
  return jsonb_build_object('code', b.code, 'room', (select name from rooms where code = b.room_code), 'status', b.status, 'price', b.price,
    'date', to_char(b.starts_at at time zone 'Europe/Istanbul', 'YYYY-MM-DD'), 'from', to_char(b.starts_at at time zone 'Europe/Istanbul', 'HH24:MI'),
    'to', to_char(b.ends_at at time zone 'Europe/Istanbul', 'HH24:MI'));
end $$;
grant execute on function web_room_booking(text, text, boolean) to anon, authenticated;

-- Web görünürlüğü ve fiyat kartı (canlıda ayrıca uygulandı)
update packages set web_blurb='1–2 kişilik kapalı oda · üyeye 80 ₺', web_features='{"Kapısı kapanan 15 m² oda","2 kişilik masa, yazı tahtası","Priz, USB, ayarlı ışık"}', web_badge='Yeni', web_highlight=true, web_visible=true where code='kapsul_saat';
update rooms set web_visible=false where kind='rota';
