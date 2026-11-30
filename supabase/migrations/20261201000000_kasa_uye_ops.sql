-- Pusula panel v2: adisyon, gün sonu, taksit takibi, indirim kuralları, iade, ön kayıt, dondurma kontrolü
-- (Supabase'e 'kasa_uye_ops' adıyla uygulandı)
create or replace function today_tr() returns date language sql stable as $$ select (now() at time zone 'Europe/Istanbul')::date $$;

create type product_category as enum ('bar','atistirmalik','kirtasiye','fotokopi','diger');
create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category product_category not null,
  price numeric(10,2) not null check (price >= 0),
  member_price numeric(10,2) check (member_price >= 0),
  unit text not null default 'adet',
  on_sale boolean not null default true,
  track_stock boolean not null default false,
  stock integer,
  sort smallint not null default 0,
  created_at timestamptz not null default now()
);
insert into products(name,category,price,member_price,unit,sort,track_stock,stock) values
  ('Çay','bar',25,null,'adet',1,false,null),
  ('Filtre kahve','bar',70,null,'adet',2,false,null),
  ('Americano','bar',80,null,'adet',3,false,null),
  ('Latte','bar',100,null,'adet',4,false,null),
  ('Soğuk içecek','bar',60,null,'adet',5,false,null),
  ('Su','bar',15,null,'adet',6,false,null),
  ('Paketli atıştırmalık (küçük)','atistirmalik',40,null,'adet',1,true,0),
  ('Paketli atıştırmalık (büyük)','atistirmalik',80,null,'adet',2,true,0),
  ('Fotokopi s/b A4','fotokopi',3,2,'sayfa',1,false,null),
  ('Fotokopi s/b A4 (50+ sayfa)','fotokopi',1.5,1.5,'sayfa',2,false,null),
  ('Renkli A4','fotokopi',15,12,'sayfa',3,false,null),
  ('Tarama','fotokopi',5,null,'sayfa',4,false,null),
  ('Spiral cilt','fotokopi',40,30,'adet',5,false,null),
  ('Optik form','kirtasiye',5,null,'adet',1,true,0),
  ('Kurşun kalem','kirtasiye',15,null,'adet',2,true,0),
  ('Tükenmez kalem','kirtasiye',20,null,'adet',3,true,0),
  ('Silgi','kirtasiye',15,null,'adet',4,true,0),
  ('Fosforlu kalem','kirtasiye',30,null,'adet',5,true,0),
  ('Yapışkan not','kirtasiye',35,null,'adet',6,true,0),
  ('Kulak tıkacı','kirtasiye',25,null,'çift',7,true,0),
  ('Kart yenileme','diger',50,null,'adet',1,false,null);

create sequence receipt_no_seq start 1;
create type sale_status as enum ('completed','voided');
create table sales (
  id uuid primary key default gen_random_uuid(),
  receipt_no integer not null unique default nextval('receipt_no_seq'),
  member_id uuid references members(id) on delete set null,
  subtotal numeric(10,2) not null,
  total numeric(10,2) not null check (total >= 0),
  payment payment_method not null,
  pos_receipt_no text,
  note text,
  status sale_status not null default 'completed',
  void_reason text,
  voided_by uuid references staff(id),
  voided_at timestamptz,
  created_by uuid references staff(id),
  created_at timestamptz not null default now()
);
create index sales_created_idx on sales(created_at desc);
create table sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  name text not null,
  category product_category not null,
  qty numeric(10,2) not null check (qty > 0),
  unit_price numeric(10,2) not null,
  line_total numeric(10,2) not null
);
create index sale_items_sale_idx on sale_items(sale_id);

alter table memberships
  add column discount_code text,
  add column referred_by uuid references members(id) on delete set null,
  add column refund_method payment_method,
  add column refund_reason text,
  add column refunded_at timestamptz,
  add column refunded_by uuid references staff(id),
  add column note text;

create table payment_plans (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references memberships(id) on delete cascade,
  seq smallint not null,
  due_on date not null,
  amount numeric(10,2) not null check (amount > 0),
  paid_at timestamptz,
  paid_method payment_method,
  paid_by uuid references staff(id),
  note text,
  unique (membership_id, seq)
);
create index payment_plans_due_idx on payment_plans(due_on) where paid_at is null;

create table cash_shifts (
  id uuid primary key default gen_random_uuid(),
  opened_at timestamptz not null default now(),
  opened_by uuid references staff(id),
  opening_cash numeric(10,2) not null default 0,
  closed_at timestamptz,
  closed_by uuid references staff(id),
  counted_cash numeric(10,2),
  expected_cash numeric(10,2),
  summary jsonb,
  note text
);
create unique index cash_shifts_one_open on cash_shifts((true)) where closed_at is null;

create type lead_status as enum ('new','contacted','waitlist','converted','lost');
create table leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  exam exam_type,
  interest text,
  guardian_phone text,
  source text not null default 'panel',
  status lead_status not null default 'new',
  note text,
  member_id uuid references members(id) on delete set null,
  kvkk_accepted_at timestamptz,
  contacted_at timestamptz,
  created_by uuid references staff(id),
  created_at timestamptz not null default now()
);
create index leads_status_idx on leads(status, created_at desc);

insert into settings(key, value) values
  ('member_cap', 'null'),
  ('discounts', '[{"code":"acilis","label":"Açılış öncesi kayıt","pct":10,"packages":["aylik"]},{"code":"kardes","label":"Kardeş","pct":10,"packages":["aylik"]},{"code":"kurum","label":"Kurum anlaşması","pct":15,"packages":["aylik"]}]'),
  ('referral_bonus_days', '7')
on conflict (key) do nothing;

alter table products enable row level security;
alter table sales enable row level security;
alter table sale_items enable row level security;
alter table payment_plans enable row level security;
alter table cash_shifts enable row level security;
alter table leads enable row level security;
create policy products_read on products for select using (is_staff());
create policy products_admin on products for all using (is_admin()) with check (is_admin());
do $$ declare t text; begin
  foreach t in array array['sales','sale_items','payment_plans','cash_shifts','leads'] loop
    execute format('create policy %1$s_staff_read on %1$s for select using (is_staff())', t);
    execute format('create policy %1$s_staff_insert on %1$s for insert with check (is_staff())', t);
    execute format('create policy %1$s_staff_update on %1$s for update using (is_staff()) with check (is_staff())', t);
    execute format('create policy %1$s_admin_delete on %1$s for delete using (is_admin())', t);
  end loop;
end $$;

create or replace function create_sale(p_member uuid, p_items jsonb, p_payment payment_method, p_pos text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_sale uuid; v_sub numeric := 0; it jsonb; pr products%rowtype; v_qty numeric; v_unit numeric; v_is_member boolean := false; v_no int;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Adisyon boş'; end if;
  if p_payment = 'card' and coalesce(trim(p_pos),'') = '' then raise exception 'Kartla ödemede POS fiş numarası gerekli'; end if;
  if p_member is not null then
    select exists (select 1 from memberships ms join packages pk on pk.id = ms.package_id
      where ms.member_id = p_member and pk.kind in ('membership','combo') and ms.status = 'active' and ms.ends_on >= today_tr()) into v_is_member;
  end if;
  insert into sales(member_id, subtotal, total, payment, pos_receipt_no, note, created_by)
    values (p_member, 0, 0, p_payment, nullif(trim(p_pos),''), nullif(trim(p_note),''), auth.uid()) returning id, receipt_no into v_sale, v_no;
  for it in select * from jsonb_array_elements(p_items) loop
    select * into pr from products where id = (it->>'product_id')::uuid and on_sale;
    if not found then raise exception 'Ürün bulunamadı ya da satışta değil'; end if;
    v_qty := (it->>'qty')::numeric;
    if v_qty is null or v_qty <= 0 then raise exception 'Adet hatalı'; end if;
    v_unit := case when v_is_member and pr.member_price is not null then pr.member_price else pr.price end;
    if pr.track_stock then
      update products set stock = coalesce(stock,0) - v_qty::int where id = pr.id;
    end if;
    insert into sale_items(sale_id, product_id, name, category, qty, unit_price, line_total)
      values (v_sale, pr.id, pr.name, pr.category, v_qty, v_unit, round(v_qty * v_unit, 2));
    v_sub := v_sub + round(v_qty * v_unit, 2);
  end loop;
  update sales set subtotal = v_sub, total = v_sub where id = v_sale;
  return jsonb_build_object('id', v_sale, 'receipt_no', v_no, 'total', v_sub, 'member_price', v_is_member);
end $$;

create or replace function void_sale(p_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare s sales%rowtype; it sale_items%rowtype;
begin
  select * into s from sales where id = p_id for update;
  if not found then raise exception 'Adisyon bulunamadı'; end if;
  if s.status = 'voided' then raise exception 'Adisyon zaten iptal'; end if;
  if not (is_admin() or (is_staff() and s.created_by = auth.uid() and s.created_at > now() - interval '30 minutes')) then
    raise exception 'Adisyonu 30 dakika içinde yalnızca kesen personel, sonrasında yönetici iptal edebilir';
  end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'İptal nedeni gerekli'; end if;
  for it in select * from sale_items where sale_id = p_id loop
    update products set stock = coalesce(stock,0) + it.qty::int where id = it.product_id and track_stock;
  end loop;
  update sales set status = 'voided', void_reason = trim(p_reason), voided_by = auth.uid(), voided_at = now() where id = p_id;
end $$;

create or replace function sell_package(
  p_member uuid, p_package uuid, p_starts date, p_payment payment_method,
  p_installments int default 1, p_pos text default null, p_discount_code text default null,
  p_custom_pct numeric default null, p_discount_reason text default null,
  p_referrer uuid default null, p_first_paid boolean default true, p_override_cap boolean default false, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  pk packages%rowtype; v_pct numeric := 0; v_total numeric; v_ends date; v_ms uuid; v_disc jsonb; v_cap int; v_active int;
  v_has_current boolean; v_bonus int; r_ms memberships%rowtype; i int; v_part numeric;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  select * into pk from packages where id = p_package and on_sale;
  if not found then raise exception 'Paket satışta değil'; end if;
  if pk.kind not in ('membership','combo','club') then raise exception 'Bu ekrandan yalnızca üyelik paketleri satılır'; end if;
  if p_member is null then raise exception 'Üye seçin'; end if;
  if p_payment <> 'transfer' and coalesce(trim(p_pos),'') = '' then raise exception 'POS fiş numarası gerekli'; end if;
  if p_installments < 1 or p_installments > pk.max_installments then raise exception 'Bu paket en fazla % taksit', pk.max_installments; end if;
  if p_installments > 1 and p_payment = 'cash' then raise exception 'Nakit ödemede taksit olmaz'; end if;

  if p_discount_code is not null and p_discount_code <> '' then
    if not pk.discountable then raise exception '% paketine indirim uygulanmaz', pk.name; end if;
    if p_discount_code = 'ozel' then
      if not is_admin() then raise exception 'Özel indirimi yalnızca yönetici yapabilir'; end if;
      v_pct := coalesce(p_custom_pct, 0);
      if coalesce(trim(p_discount_reason),'') = '' then raise exception 'Özel indirim için neden yazın'; end if;
    else
      select d into v_disc from settings s, jsonb_array_elements(s.value) d where s.key = 'discounts' and d->>'code' = p_discount_code;
      if v_disc is null then raise exception 'İndirim kodu tanımsız'; end if;
      if not (v_disc->'packages') ? pk.code then raise exception '% indirimi bu pakette geçerli değil', v_disc->>'label'; end if;
      v_pct := (v_disc->>'pct')::numeric;
    end if;
    if v_pct <= 0 or v_pct > (select (value#>>'{}')::numeric from settings where key = 'max_discount_pct') then raise exception 'İndirim %%0 ile %%20 arasında olmalı'; end if;
  end if;

  select exists (select 1 from memberships ms join packages p2 on p2.id = ms.package_id
     where ms.member_id = p_member and p2.kind in ('membership','combo') and ms.status in ('active','frozen') and ms.ends_on >= today_tr()) into v_has_current;
  select nullif(value#>>'{}','null')::int into v_cap from settings where key = 'member_cap';
  if v_cap is not null and not v_has_current and pk.kind in ('membership','combo') then
    select count(distinct ms.member_id) into v_active from memberships ms join packages p2 on p2.id = ms.package_id
      where p2.kind in ('membership','combo') and ms.status in ('active','frozen') and ms.ends_on >= today_tr();
    if v_active >= v_cap and not (p_override_cap and is_admin()) then
      raise exception 'Üye tavanı dolu (% / %). Bekleme listesine ekleyin ya da yönetici onayıyla satın.', v_active, v_cap;
    end if;
  end if;

  v_total := round(pk.price * (1 - v_pct/100));
  v_ends := p_starts + coalesce(pk.duration_days, 300) - 1;
  insert into memberships(member_id, package_id, list_price, discount_pct, discount_code, discount_reason, total, payment, installments,
     pos_receipt_no, starts_on, ends_on, freeze_days_left, sold_by, referred_by, note)
  values (p_member, pk.id, pk.price, v_pct, nullif(p_discount_code,''), nullif(trim(p_discount_reason),''), v_total, p_payment, p_installments,
     nullif(trim(p_pos),''), p_starts, v_ends, pk.freeze_days, auth.uid(), p_referrer, nullif(trim(p_note),''))
  returning id into v_ms;

  if p_payment = 'transfer' and p_installments > 1 then
    for i in 1..p_installments loop
      v_part := case when i < p_installments then floor(v_total / p_installments) else v_total - floor(v_total / p_installments) * (p_installments - 1) end;
      insert into payment_plans(membership_id, seq, due_on, amount, paid_at, paid_method, paid_by)
        values (v_ms, i, (p_starts + make_interval(months => i - 1))::date, v_part,
                case when i = 1 and p_first_paid then now() end, case when i = 1 and p_first_paid then 'transfer'::payment_method end,
                case when i = 1 and p_first_paid then auth.uid() end);
    end loop;
  end if;

  if p_referrer is not null and p_referrer <> p_member and pk.code in ('aylik','yillik','hedef') then
    select (value#>>'{}')::int into v_bonus from settings where key = 'referral_bonus_days';
    select ms.* into r_ms from memberships ms join packages p2 on p2.id = ms.package_id
      where ms.member_id = p_referrer and p2.kind in ('membership','combo') and ms.status = 'active' and ms.ends_on >= today_tr()
      order by ms.ends_on desc limit 1;
    if found then
      update memberships set ends_on = ends_on + coalesce(v_bonus,7) where id = r_ms.id;
      insert into member_notes(member_id, kind, body, created_by)
        values (p_referrer, 'note', format('Arkadaşını getir: %s gün eklendi (%s)', coalesce(v_bonus,7), (select full_name from members where id = p_member)), auth.uid());
    end if;
  end if;

  update members set is_candidate = false, updated_at = now() where id = p_member;
  update leads set status = 'converted' where member_id = p_member and status <> 'converted';
  return jsonb_build_object('id', v_ms, 'total', v_total, 'ends_on', v_ends);
end $$;

create or replace function pay_installment(p_id uuid, p_method payment_method, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  update payment_plans set paid_at = now(), paid_method = p_method, paid_by = auth.uid(), note = nullif(trim(p_note),'')
    where id = p_id and paid_at is null;
  if not found then raise exception 'Taksit bulunamadı ya da ödenmiş'; end if;
end $$;

create or replace function refund_quote(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare ms memberships%rowtype; pk packages%rowtype; v_paid numeric; v_used_visits int; v_months int; v_amount numeric; v_rule text;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  select * into ms from memberships where id = p_id; select * into pk from packages where id = ms.package_id;
  if exists (select 1 from payment_plans where membership_id = p_id) then
    select coalesce(sum(amount) filter (where paid_at is not null), 0) into v_paid from payment_plans where membership_id = p_id;
  else v_paid := ms.total; end if;
  select count(*) into v_used_visits from visits where membership_id = p_id;
  if now() - ms.created_at < interval '3 days' and v_used_visits = 0 then
    v_amount := v_paid; v_rule := '3 gün içinde ve hiç kullanılmamış: tam iade';
  elsif pk.kind = 'single_entry' then
    v_amount := 0; v_rule := 'Tek giriş iade edilmez';
  elsif pk.code in ('yillik','hedef') then
    v_months := greatest(1, ceil(extract(epoch from (now() - (ms.starts_on::timestamp at time zone 'Europe/Istanbul'))) / (30*86400))::int);
    v_amount := greatest(0, v_paid - v_months * 5000);
    v_rule := format('Kullanılan %s ay × 5.000 ₺ düşüldü (tahsil edilen %s ₺)', v_months, v_paid);
  else
    v_amount := 0; v_rule := '3 günden sonra bu pakette iade yok';
  end if;
  return jsonb_build_object('amount', v_amount, 'paid', v_paid, 'rule', v_rule, 'visits', v_used_visits);
end $$;

create or replace function refund_membership(p_id uuid, p_amount numeric, p_method payment_method, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare ms memberships%rowtype; v_paid numeric;
begin
  if not is_admin() then raise exception 'İadeyi yalnızca yönetici yapabilir'; end if;
  select * into ms from memberships where id = p_id for update;
  if not found or ms.status = 'refunded' then raise exception 'Satış bulunamadı ya da zaten iade edildi'; end if;
  if exists (select 1 from payment_plans where membership_id = p_id) then
    select coalesce(sum(amount) filter (where paid_at is not null), 0) into v_paid from payment_plans where membership_id = p_id;
  else v_paid := ms.total; end if;
  if p_amount < 0 or p_amount > v_paid then raise exception 'İade tutarı 0 ile tahsil edilen % ₺ arasında olmalı', v_paid; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'İade nedeni gerekli'; end if;
  update memberships set status = 'refunded', refund_amount = p_amount, refund_method = p_method, refund_reason = trim(p_reason),
     refunded_at = now(), refunded_by = auth.uid(), ends_on = least(ends_on, today_tr()) where id = p_id;
  delete from payment_plans where membership_id = p_id and paid_at is null;
  update lockers set membership_id = null where membership_id = p_id;
end $$;

alter table freezes drop constraint if exists freezes_check;
alter table freezes add constraint freezes_min_len check (status in ('ended','rejected') or ends_on >= starts_on + 2);
create or replace function end_freeze(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f freezes%rowtype; v_back int;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  select * into f from freezes where id = p_id and status = 'approved' for update;
  if not found then raise exception 'Dondurma bulunamadı'; end if;
  if f.ends_on < today_tr() then raise exception 'Dondurma zaten bitmiş'; end if;
  if f.starts_on > today_tr() then
    v_back := f.ends_on - f.starts_on + 1;
    update freezes set status = 'rejected' where id = p_id;
  else
    v_back := f.ends_on - today_tr() + 1;
    update freezes set ends_on = today_tr() - 1, status = 'ended' where id = p_id;
  end if;
  update memberships set freeze_days_left = freeze_days_left + v_back, ends_on = ends_on - v_back where id = f.membership_id;
end $$;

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
  lines as (
    select 'paket' as src, m, amt from pk where kind <> 'single_entry'
    union all select 'tek_giris', m, amt from pk where kind = 'single_entry'
    union all select 'taksit', m, amt from pl
    union all select 'adisyon', m, amt from ad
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

create or replace function open_shift(p_cash numeric) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  if exists (select 1 from cash_shifts where closed_at is null) then raise exception 'Açık bir kasa zaten var'; end if;
  insert into cash_shifts(opened_by, opening_cash) values (auth.uid(), coalesce(p_cash,0)) returning id into v;
  return v;
end $$;

create or replace function close_shift(p_counted numeric, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare s cash_shifts%rowtype; v_sum jsonb; v_expected numeric;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;
  select * into s from cash_shifts where closed_at is null for update;
  if not found then raise exception 'Açık kasa yok'; end if;
  v_sum := cash_summary(s.opened_at, now());
  v_expected := s.opening_cash + coalesce((v_sum->'by_method'->>'cash')::numeric, 0);
  update cash_shifts set closed_at = now(), closed_by = auth.uid(), counted_cash = p_counted, expected_cash = v_expected,
    summary = v_sum, note = nullif(trim(p_note),'') where id = s.id;
  return v_sum || jsonb_build_object('expected_cash', v_expected, 'counted_cash', p_counted, 'diff', p_counted - v_expected);
end $$;

create or replace function submit_lead(p_name text, p_phone text, p_exam text default null, p_interest text default null,
  p_guardian text default null, p_source text default 'web', p_kvkk boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_phone text := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 10); v uuid;
begin
  if length(trim(coalesce(p_name,''))) < 3 then raise exception 'Ad soyad gerekli'; end if;
  if length(v_phone) <> 10 then raise exception 'Telefon 10 haneli olmalı'; end if;
  if not p_kvkk then raise exception 'KVKK onayı gerekli'; end if;
  if exists (select 1 from leads where phone = v_phone and created_at > now() - interval '1 day') then
    return jsonb_build_object('ok', true, 'duplicate', true);
  end if;
  insert into leads(full_name, phone, exam, interest, guardian_phone, source, kvkk_accepted_at, created_by)
    values (trim(p_name), v_phone, case when p_exam in ('YKS','LGS','KPSS','ALES','DGS','Diğer') then p_exam::exam_type end,
      nullif(trim(p_interest),''), nullif(regexp_replace(coalesce(p_guardian,''), '\D', '', 'g'),''), left(coalesce(p_source,'web'),20), now(),
      case when is_staff() then auth.uid() end)
    returning id into v;
  return jsonb_build_object('ok', true, 'id', v);
end $$;

create or replace function check_in_out(p_code text, p_hall hall default 'odak')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_member members%rowtype; v_ms memberships%rowtype; v_open visits%rowtype; v_ticket memberships%rowtype; v_fz freezes%rowtype;
  v_code text := trim(p_code); v_digits text := regexp_replace(trim(p_code), '\D', '', 'g'); v_warn text;
begin
  if not is_staff() then raise exception 'yetkisiz'; end if;

  select ms.* into v_ticket from memberships ms join packages p on p.id = ms.package_id
   where ms.ticket_code = v_code and p.kind = 'single_entry';
  if found then
    select * into v_open from visits where membership_id = v_ticket.id and checked_out_at is null;
    if found then
      update visits set checked_out_at = now() where id = v_open.id;
      return jsonb_build_object('result','checked_out','name','Tek giriş','detail','Bilet', 'minutes', round(extract(epoch from now() - v_open.checked_in_at)/60));
    end if;
    if v_ticket.status <> 'active' or v_ticket.ends_on < today_tr() or exists (select 1 from visits where membership_id = v_ticket.id) then
      return jsonb_build_object('result','denied','name','Tek giriş','detail','Bilet kullanılmış ya da süresi geçmiş');
    end if;
    insert into visits(membership_id, hall, created_by) values (v_ticket.id, p_hall, auth.uid());
    return jsonb_build_object('result','checked_in','name','Tek giriş','detail','Bilet · ' || coalesce(v_ticket.pos_receipt_no,''));
  end if;

  select * into v_member from members
   where qr_secret = replace(v_code, 'P:', '') or member_no::text = v_code
      or (length(v_digits) >= 10 and right(regexp_replace(phone, '\D', '', 'g'), 10) = right(v_digits, 10))
   limit 1;
  if not found then return jsonb_build_object('result','not_found'); end if;

  select * into v_open from visits where member_id = v_member.id and checked_out_at is null;
  if found then
    update visits set checked_out_at = now() where id = v_open.id;
    return jsonb_build_object('result','checked_out','member_id',v_member.id,'name',v_member.full_name,
      'minutes', round(extract(epoch from now() - v_open.checked_in_at)/60));
  end if;

  select ms.* into v_ms from memberships ms join packages p on p.id = ms.package_id
   where ms.member_id = v_member.id and p.kind in ('membership','combo') and ms.status = 'active' and ms.ends_on >= today_tr()
     and ms.starts_on <= today_tr()
   order by ms.ends_on desc limit 1;
  if not found then
    return jsonb_build_object('result','denied','member_id',v_member.id,'name',v_member.full_name,'detail','Aktif üyelik yok');
  end if;
  select * into v_fz from freezes where membership_id = v_ms.id and status = 'approved' and today_tr() between starts_on and ends_on limit 1;
  if found then
    return jsonb_build_object('result','denied','member_id',v_member.id,'name',v_member.full_name,
      'detail', format('Üyelik %s tarihine kadar dondurulmuş', to_char(v_fz.ends_on,'DD.MM.YYYY')), 'freeze_id', v_fz.id);
  end if;
  select body into v_warn from member_notes where member_id = v_member.id and kind = 'warning' and created_at > now() - interval '30 days' order by created_at desc limit 1;
  if exists (select 1 from payment_plans pp where pp.membership_id = v_ms.id and pp.paid_at is null and pp.due_on < today_tr() - 7) then
    v_warn := coalesce(v_warn || ' · ', '') || 'Gecikmiş taksit var';
  end if;
  insert into visits(member_id, membership_id, hall, created_by) values (v_member.id, v_ms.id, p_hall, auth.uid());
  return jsonb_build_object('result','checked_in','member_id',v_member.id,'name',v_member.full_name,
    'days_left', v_ms.ends_on - today_tr(), 'warning', v_warn);
end $$;

do $$ declare f text; begin
  foreach f in array array[
    'create_sale(uuid,jsonb,payment_method,text,text)','void_sale(uuid,text)',
    'sell_package(uuid,uuid,date,payment_method,integer,text,text,numeric,text,uuid,boolean,boolean,text)',
    'pay_installment(uuid,payment_method,text)','refund_quote(uuid)','refund_membership(uuid,numeric,payment_method,text)',
    'end_freeze(uuid)','cash_summary(timestamptz,timestamptz)','open_shift(numeric)','close_shift(numeric,text)'] loop
    execute format('revoke execute on function %s from anon, public', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
revoke execute on function submit_lead(text,text,text,text,text,text,boolean) from public;
grant execute on function submit_lead(text,text,text,text,text,text,boolean) to anon, authenticated;
