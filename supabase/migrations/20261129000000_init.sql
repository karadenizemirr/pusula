-- Pusula Kütüphane & Kafe · panel v1 şeması
create extension if not exists pgcrypto;

-- ---------- Tipler ----------
create type staff_role as enum ('admin','staff','proctor');
create type exam_type as enum ('YKS','LGS','KPSS','ALES','DGS','Diğer');
create type package_kind as enum ('single_entry','membership','combo','club','locker','room_hourly');
create type payment_method as enum ('card','cash','transfer');
create type membership_status as enum ('active','frozen','expired','cancelled','refunded');
create type freeze_status as enum ('requested','approved','rejected','ended');
create type hall as enum ('odak','meydan');
create type note_kind as enum ('note','warning');
create type checklist_kind as enum ('opening','closing');

-- ---------- Personel ----------
create table staff (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role staff_role not null default 'staff',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where id = auth.uid() and active and role in ('admin','staff'));
$$;
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where id = auth.uid() and active and role = 'admin');
$$;

-- ---------- Ayarlar ----------
create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into settings(key, value) values
  ('capacity', '{"odak":48,"meydan":24}'),
  ('single_entry_stop_pct', '90'),
  ('max_discount_pct', '20');

-- ---------- Üyeler ----------
create sequence member_no_seq start 1001;
create table members (
  id uuid primary key default gen_random_uuid(),
  member_no integer not null unique default nextval('member_no_seq'),
  full_name text not null,
  phone text not null unique,
  exam exam_type,
  birth_year smallint check (birth_year between 1940 and 2025),
  guardian_phone text,
  is_candidate boolean not null default false,          -- ön kayıt / aday
  source text,                                          -- web, instagram, kasa...
  kvkk_accepted_at timestamptz,
  ranking_consent boolean not null default false,
  qr_secret text not null default encode(gen_random_bytes(18), 'hex'),
  card_reissues smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index members_name_idx on members using gin (to_tsvector('simple', full_name));

create table member_notes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  kind note_kind not null default 'note',
  body text not null,
  created_by uuid references staff(id),
  created_at timestamptz not null default now()
);

-- ---------- Paketler ----------
create table packages (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  kind package_kind not null,
  price numeric(10,2) not null check (price >= 0),
  member_price numeric(10,2),                 -- üyeye farklı fiyat (Rota odası)
  duration_days integer,                      -- null: gün sonu / saatlik
  freeze_days integer not null default 0,
  discountable boolean not null default false,
  max_installments smallint not null default 1,
  on_sale boolean not null default true,
  sort smallint not null default 0,
  created_at timestamptz not null default now()
);

create table price_changes (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references packages(id) on delete cascade,
  new_price numeric(10,2) not null,
  effective_on date not null,
  announced_at timestamptz,
  applied_at timestamptz,
  created_by uuid references staff(id),
  created_at timestamptz not null default now()
);

insert into packages(code,name,kind,price,member_price,duration_days,freeze_days,discountable,max_installments,on_sale,sort) values
  ('tek_giris','Tek giriş','single_entry',200,null,null,0,false,1,true,1),
  ('aylik','Aylık','membership',5000,null,30,0,true,1,true,2),
  ('yillik','Yıllık','membership',45000,null,365,30,false,10,true,3),
  ('hedef','Hedef Paketi','combo',50000,null,365,30,false,10,false,4),
  ('sezon_kulup','Sezonluk kulüp','club',7500,null,null,0,false,1,false,5),
  ('dolap','Dolap','locker',300,null,30,0,false,1,true,6),
  ('rota_saat','Rota odası','room_hourly',150,100,null,0,false,1,true,7);

-- ---------- Satışlar / üyelikler ----------
create table memberships (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete restrict,     -- tek girişte boş olabilir
  package_id uuid not null references packages(id),
  list_price numeric(10,2) not null,
  discount_pct numeric(5,2) not null default 0 check (discount_pct between 0 and 20),
  discount_reason text,
  total numeric(10,2) not null,
  payment payment_method not null,
  installments smallint not null default 1,
  pos_receipt_no text,
  starts_on date not null default current_date,
  ends_on date not null,
  freeze_days_left integer not null default 0,
  status membership_status not null default 'active',
  ticket_code text unique default encode(gen_random_bytes(9), 'hex'),  -- tek giriş QR
  refund_amount numeric(10,2),
  sold_by uuid references staff(id),
  created_at timestamptz not null default now()
);
create index memberships_member_idx on memberships(member_id, ends_on desc);

create table freezes (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references memberships(id) on delete cascade,
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on + 2),   -- en az 3 gün
  status freeze_status not null default 'requested',
  requested_via text not null default 'panel',
  decided_by uuid references staff(id),
  created_at timestamptz not null default now()
);

-- ---------- Giriş-çıkış ----------
create table visits (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete set null,
  membership_id uuid references memberships(id) on delete set null,
  hall hall not null default 'odak',
  checked_in_at timestamptz not null default now(),
  checked_out_at timestamptz,
  auto_closed boolean not null default false,
  created_by uuid references staff(id)
);
create index visits_open_idx on visits(checked_in_at) where checked_out_at is null;
create index visits_member_idx on visits(member_id, checked_in_at desc);

-- ---------- Dolap, oda, kontrol listesi ----------
create table lockers (
  code text primary key,
  membership_id uuid references memberships(id) on delete set null
);
insert into lockers(code) select 'D-' || lpad(g::text, 2, '0') from generate_series(1, 40) g;

create table room_bookings (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete set null,
  contact_name text,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  price numeric(10,2) not null,
  pos_receipt_no text,
  status text not null default 'booked' check (status in ('booked','arrived','no_show','cancelled')),
  created_by uuid references staff(id),
  created_at timestamptz not null default now()
);

create table checklist_runs (
  id uuid primary key default gen_random_uuid(),
  kind checklist_kind not null,
  run_date date not null default current_date,
  items jsonb not null,            -- [{label, done, by, at}]
  unique (kind, run_date)
);

-- ---------- Görünümler ----------
create or replace view member_overview with (security_invoker = on) as
select m.*,
  cur.id as membership_id, cur.ends_on, cur.freeze_days_left, cur.status as membership_status,
  p.name as package_name, p.kind as package_kind,
  (cur.ends_on - current_date) as days_left,
  lv.last_visit_at,
  case
    when m.is_candidate and cur.id is null then 'Aday'
    when cur.id is null then 'Süresi doldu'
    when cur.status = 'frozen' then 'Donduruldu'
    when cur.ends_on - current_date <= 7 then 'Bitiyor'
    else 'Aktif'
  end as display_status
from members m
left join lateral (
  select ms.* from memberships ms
  join packages pk on pk.id = ms.package_id
  where ms.member_id = m.id and pk.kind in ('membership','combo')
    and ms.status in ('active','frozen') and ms.ends_on >= current_date
  order by ms.ends_on desc limit 1
) cur on true
left join packages p on p.id = cur.package_id
left join lateral (
  select max(v.checked_in_at) as last_visit_at from visits v where v.member_id = m.id
) lv on true;

create or replace view occupancy_now with (security_invoker = on) as
select hall, count(*)::int as inside
from visits where checked_out_at is null group by hall;

-- ---------- Kasa: QR / üye no ile giriş-çıkış ----------
create or replace function check_in_out(p_code text, p_hall hall default 'odak')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_member members%rowtype;
  v_ms memberships%rowtype;
  v_open visits%rowtype;
  v_code text := trim(p_code);
  v_ticket memberships%rowtype;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;

  -- 1) Tek giriş bileti
  select ms.* into v_ticket from memberships ms join packages p on p.id = ms.package_id
   where ms.ticket_code = v_code and p.kind = 'single_entry';
  if found then
    select * into v_open from visits where membership_id = v_ticket.id and checked_out_at is null;
    if found then
      update visits set checked_out_at = now() where id = v_open.id;
      return jsonb_build_object('result','checked_out','name','Tek giriş','detail','Bilet');
    end if;
    if v_ticket.ends_on < current_date or exists (select 1 from visits where membership_id = v_ticket.id) then
      return jsonb_build_object('result','denied','name','Tek giriş','detail','Bilet kullanılmış ya da süresi geçmiş');
    end if;
    insert into visits(membership_id, hall, created_by) values (v_ticket.id, p_hall, auth.uid());
    return jsonb_build_object('result','checked_in','name','Tek giriş','detail','Bilet · ' || coalesce(v_ticket.pos_receipt_no,''));
  end if;

  -- 2) Üye QR (P:<secret>), üye no ya da telefon
  select * into v_member from members
   where qr_secret = replace(v_code, 'P:', '')
      or member_no::text = v_code
      or regexp_replace(phone, '\D', '', 'g') = regexp_replace(v_code, '\D', '', 'g')
   limit 1;
  if not found then
    return jsonb_build_object('result','not_found');
  end if;

  select * into v_open from visits where member_id = v_member.id and checked_out_at is null;
  if found then
    update visits set checked_out_at = now() where id = v_open.id;
    return jsonb_build_object('result','checked_out','member_id',v_member.id,'name',v_member.full_name,
      'minutes', round(extract(epoch from now() - v_open.checked_in_at)/60));
  end if;

  select ms.* into v_ms from memberships ms join packages p on p.id = ms.package_id
   where ms.member_id = v_member.id and p.kind in ('membership','combo')
     and ms.status = 'active' and ms.ends_on >= current_date
   order by ms.ends_on desc limit 1;
  if not found then
    return jsonb_build_object('result','denied','member_id',v_member.id,'name',v_member.full_name,
      'detail','Aktif üyelik yok');
  end if;

  insert into visits(member_id, membership_id, hall, created_by) values (v_member.id, v_ms.id, p_hall, auth.uid());
  return jsonb_build_object('result','checked_in','member_id',v_member.id,'name',v_member.full_name,
    'days_left', v_ms.ends_on - current_date);
end $$;

-- Gün sonu: açık kalan girişleri kapat (cron ile 03.00'te çağrılabilir)
create or replace function close_open_visits() returns integer
language sql security definer set search_path = public as $$
  with u as (
    update visits set checked_out_at = date_trunc('day', checked_in_at) + interval '1 day' - interval '1 second',
                      auto_closed = true
    where checked_out_at is null and checked_in_at < date_trunc('day', now())
    returning 1)
  select count(*)::int from u;
$$;

-- ---------- RLS ----------
alter table staff enable row level security;
alter table settings enable row level security;
alter table members enable row level security;
alter table member_notes enable row level security;
alter table packages enable row level security;
alter table price_changes enable row level security;
alter table memberships enable row level security;
alter table freezes enable row level security;
alter table visits enable row level security;
alter table lockers enable row level security;
alter table room_bookings enable row level security;
alter table checklist_runs enable row level security;

create policy staff_self_read on staff for select using (id = auth.uid() or is_admin());
create policy staff_admin_write on staff for all using (is_admin()) with check (is_admin());

create policy settings_read on settings for select using (is_staff());
create policy settings_admin on settings for all using (is_admin()) with check (is_admin());

create policy packages_read on packages for select using (is_staff());
create policy packages_admin on packages for all using (is_admin()) with check (is_admin());
create policy price_changes_admin on price_changes for all using (is_admin()) with check (is_admin());

-- Personelin günlük işleri; silme ve iade yalnızca yönetici
do $$ declare t text; begin
  foreach t in array array['members','member_notes','memberships','freezes','visits','lockers','room_bookings','checklist_runs'] loop
    execute format('create policy %1$s_staff_read on %1$s for select using (is_staff())', t);
    execute format('create policy %1$s_staff_insert on %1$s for insert with check (is_staff())', t);
    execute format('create policy %1$s_staff_update on %1$s for update using (is_staff()) with check (is_staff())', t);
    execute format('create policy %1$s_admin_delete on %1$s for delete using (is_admin())', t);
  end loop;
end $$;

-- İade yalnızca yönetici: personel status = refunded yapamaz
create or replace function guard_refund() returns trigger language plpgsql set search_path = public as $$
begin
  if new.status = 'refunded' and old.status <> 'refunded' and not is_admin() then
    raise exception 'İade işlemini yalnızca yönetici yapabilir';
  end if;
  return new;
end $$;
create trigger memberships_guard_refund before update on memberships
  for each row execute function guard_refund();

revoke execute on function check_in_out(text, hall) from anon, public;
grant execute on function check_in_out(text, hall) to authenticated;
revoke execute on function close_open_visits() from anon, authenticated, public;
