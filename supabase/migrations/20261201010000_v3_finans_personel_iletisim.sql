-- Pusula panel v3: giderler, kâr-zarar, stok/tedarik, personel (vardiya, puantaj, yetki), işlem geçmişi, iletişim, etkinlik, sıralama

-- ---------- Yetki bayrakları ----------
insert into settings(key, value) values
  ('staff_permissions', '{"reports":true,"stock":true,"expenses_add":false,"discounts":true,"messages":true,"events":true}')
on conflict (key) do nothing;

create or replace function staff_can(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or (is_staff() and coalesce((select (value->>p)::boolean from settings where key = 'staff_permissions'), false));
$$;

-- ---------- Tedarikçi ve gider ----------
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  phone text,
  note text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create type expense_category as enum ('kira','maas','sgk','elektrik','dogalgaz','su','internet','tedarik_bar','tedarik_kirtasiye','kitapcik','bakim','pazarlama','vergi','muhasebe','diger');
create table expenses (
  id uuid primary key default gen_random_uuid(),
  category expense_category not null,
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  paid_on date not null default today_tr(),
  method payment_method not null default 'transfer',
  supplier_id uuid references suppliers(id) on delete set null,
  document_no text,
  recurring boolean not null default false,
  created_by uuid references staff(id),
  created_at timestamptz not null default now()
);
create index expenses_paid_idx on expenses(paid_on desc);

-- ---------- Stok hareketleri ----------
create type stock_kind as enum ('purchase','count','waste','return');
create table stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  kind stock_kind not null,
  qty integer not null,                       -- + giriş, - çıkış (sayımda fark)
  unit_cost numeric(10,2),
  supplier_id uuid references suppliers(id) on delete set null,
  expense_id uuid references expenses(id) on delete set null,
  note text,
  created_by uuid references staff(id),
  created_at timestamptz not null default now()
);
create index stock_movements_product_idx on stock_movements(product_id, created_at desc);
alter table products add column cost numeric(10,2), add column min_stock integer not null default 5;

create or replace function stock_in(p_product uuid, p_qty int, p_unit_cost numeric, p_supplier uuid default null, p_expense boolean default true, p_method payment_method default 'cash', p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare pr products%rowtype; v_exp uuid;
begin
  if not staff_can('stock') then raise exception 'Stok işlemi yetkiniz yok'; end if;
  select * into pr from products where id = p_product for update;
  if not found or not pr.track_stock then raise exception 'Ürün stok takibinde değil'; end if;
  if p_qty <= 0 then raise exception 'Adet sıfırdan büyük olmalı'; end if;
  if p_expense and coalesce(p_unit_cost,0) > 0 then
    if not (is_admin() or staff_can('expenses_add')) then raise exception 'Gider kaydı yetkiniz yok; gideri kaydetmeden girin'; end if;
    insert into expenses(category, description, amount, method, supplier_id, created_by)
      values (case when pr.category in ('kirtasiye','fotokopi') then 'tedarik_kirtasiye'::expense_category else 'tedarik_bar'::expense_category end,
              format('%s × %s', pr.name, p_qty), round(p_qty * p_unit_cost, 2), p_method, p_supplier, auth.uid())
      returning id into v_exp;
  end if;
  insert into stock_movements(product_id, kind, qty, unit_cost, supplier_id, expense_id, note, created_by)
    values (p_product, 'purchase', p_qty, p_unit_cost, p_supplier, v_exp, nullif(trim(p_note),''), auth.uid());
  update products set stock = coalesce(stock,0) + p_qty, cost = coalesce(p_unit_cost, cost) where id = p_product;
end $$;

create or replace function stock_adjust(p_product uuid, p_kind stock_kind, p_value int, p_note text default null)
returns int language plpgsql security definer set search_path = public as $$
declare pr products%rowtype; v_diff int;
begin
  if not staff_can('stock') then raise exception 'Stok işlemi yetkiniz yok'; end if;
  select * into pr from products where id = p_product for update;
  if not found or not pr.track_stock then raise exception 'Ürün stok takibinde değil'; end if;
  if p_kind = 'count' then v_diff := p_value - coalesce(pr.stock,0);
  elsif p_kind = 'waste' then v_diff := -abs(p_value);
  elsif p_kind = 'return' then v_diff := -abs(p_value);
  else raise exception 'Geçersiz işlem'; end if;
  if p_kind <> 'count' and coalesce(trim(p_note),'') = '' then raise exception 'Fire/iade için açıklama gerekli'; end if;
  insert into stock_movements(product_id, kind, qty, note, created_by) values (p_product, p_kind, v_diff, nullif(trim(p_note),''), auth.uid());
  update products set stock = coalesce(stock,0) + v_diff where id = p_product;
  return v_diff;
end $$;

-- ---------- Personel: vardiya ve puantaj ----------
create table staff_shifts (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff(id) on delete cascade,
  day date not null,
  starts time not null,
  ends time not null,
  note text,
  created_at timestamptz not null default now(),
  unique (staff_id, day, starts)
);
create table staff_attendance (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff(id) on delete cascade,
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  note text
);
create unique index staff_attendance_one_open on staff_attendance(staff_id) where clock_out is null;

create or replace function clock_toggle() returns jsonb
language plpgsql security definer set search_path = public as $$
declare a staff_attendance%rowtype;
begin
  if not exists (select 1 from staff where id = auth.uid() and active) then raise exception 'yetkisiz'; end if;
  select * into a from staff_attendance where staff_id = auth.uid() and clock_out is null;
  if found then
    update staff_attendance set clock_out = now() where id = a.id;
    return jsonb_build_object('state','out','minutes', round(extract(epoch from now() - a.clock_in)/60));
  end if;
  insert into staff_attendance(staff_id) values (auth.uid());
  return jsonb_build_object('state','in');
end $$;

-- ---------- İşlem geçmişi ----------
create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  actor_name text,
  tbl text not null,
  row_id text,
  action text not null,
  changes jsonb
);
create index audit_log_at_idx on audit_log(at desc);
create index audit_log_tbl_idx on audit_log(tbl, row_id);

create or replace function audit_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_old jsonb; v_new jsonb; v_ch jsonb; v_id text;
begin
  v_old := case when tg_op <> 'INSERT' then to_jsonb(old) - 'qr_secret' - 'updated_at' end;
  v_new := case when tg_op <> 'DELETE' then to_jsonb(new) - 'qr_secret' - 'updated_at' end;
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(k, jsonb_build_array(v_old->k, v_new->k)) into v_ch
      from jsonb_object_keys(v_new) k where (v_new->k) is distinct from (v_old->k);
    if v_ch is null then
      if tg_table_name = 'members' and to_jsonb(old)->>'qr_secret' is distinct from to_jsonb(new)->>'qr_secret' then v_ch := '{"qr_secret":["eski","yeni"]}';
      else return new; end if;
    end if;
  elsif tg_op = 'INSERT' then v_ch := v_new;
  else v_ch := v_old; end if;
  v_id := coalesce(v_new->>'id', v_old->>'id', v_new->>'key', v_old->>'key', v_new->>'code', v_old->>'code');
  insert into audit_log(actor, actor_name, tbl, row_id, action, changes)
    values (auth.uid(), (select full_name from staff where id = auth.uid()), tg_table_name, v_id, lower(tg_op), v_ch);
  return coalesce(new, old);
end $$;

do $$ declare t text; begin
  foreach t in array array['members','memberships','sales','payment_plans','freezes','cash_shifts','settings','products','packages','expenses','staff','leads','lockers','suppliers','staff_shifts'] loop
    execute format('create trigger %1$s_audit after insert or update or delete on %1$s for each row execute function audit_trg()', t);
  end loop;
end $$;

-- ---------- İletişim ----------
create table message_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  segment text not null,
  body text not null,
  sort smallint not null default 0,
  created_at timestamptz not null default now()
);
insert into message_templates(name, segment, body, sort) values
  ('Üyelik bitiyor','ending','Merhaba {ad}, Pusula {paket} üyeliğin {bitis} tarihinde bitiyor ({gun} gün kaldı). Yenilemek için kasaya uğrayabilir ya da bu mesaja yazabilirsin. Hedefine yol al!',1),
  ('Yenilemeyenler','expired','Merhaba {ad}, seni Pusula''da özledik! Üyeliğin {bitis} tarihinde sona erdi. Masan seni bekliyor; bu hafta yenilersen ilk gün çayın bizden.',2),
  ('Gelmeyenler','inactive','Merhaba {ad}, {son} gündür Pusula''ya uğramadın. Her şey yolunda mı? Programına yeniden başlamak için masan hazır.',3),
  ('Gecikmiş taksit','overdue','Merhaba {ad}, {paket} paketinin {tutar} tutarındaki taksiti gecikti. Havaleyi yaptıysan dekontu bu numaraya gönderebilirsin. Teşekkürler!',4),
  ('Ön kayıt dönüşü','leads','Merhaba {ad}, Pusula Kütüphane & Kafe''ye ön kaydın için teşekkürler! Paketler ve açılış hakkında bilgi vermek istiyoruz. Uygun olduğun bir saat yazabilir misin?',5),
  ('Etkinlik duyurusu','active','Merhaba {ad}, Pusula''da bu hafta bir etkinliğimiz var. Ayrıntılar ve kayıt için kasaya uğrayabilir ya da bu mesaja yazabilirsin.',6);

create table message_log (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete cascade,
  lead_id uuid references leads(id) on delete cascade,
  segment text not null,
  body text not null,
  sent_by uuid references staff(id),
  sent_at timestamptz not null default now()
);
create index message_log_member_idx on message_log(member_id, sent_at desc);

-- ---------- Etkinlikler ----------
create table events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind text not null default 'soylesi',
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text not null default 'Meydan',
  capacity int,
  description text,
  cancelled boolean not null default false,
  created_by uuid references staff(id),
  created_at timestamptz not null default now()
);
create table event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  member_id uuid references members(id) on delete cascade,
  name text,
  phone text,
  attended boolean not null default false,
  created_at timestamptz not null default now(),
  unique (event_id, member_id)
);

-- ---------- Sıralama: "Bugün kaç saat?" ----------
create or replace function leaderboard(p_from timestamptz, p_to timestamptz, p_limit int default 20)
returns table(rank int, member_id uuid, display_name text, exam text, minutes int, visits int)
language sql stable security definer set search_path = public as $$
  select row_number() over (order by sum(extract(epoch from (least(coalesce(v.checked_out_at, now()), p_to) - greatest(v.checked_in_at, p_from)))) desc)::int,
         m.id,
         split_part(m.full_name, ' ', 1) || ' ' || left(split_part(m.full_name, ' ', array_length(string_to_array(m.full_name, ' '), 1)), 1) || '.',
         m.exam::text,
         round(sum(extract(epoch from (least(coalesce(v.checked_out_at, now()), p_to) - greatest(v.checked_in_at, p_from)))) / 60)::int,
         count(*)::int
  from visits v join members m on m.id = v.member_id
  where is_staff() and m.ranking_consent and v.checked_in_at < p_to and coalesce(v.checked_out_at, now()) > p_from
  group by m.id, m.full_name, m.exam
  order by 5 desc
  limit p_limit;
$$;

-- ---------- RLS ----------
alter table suppliers enable row level security;
alter table expenses enable row level security;
alter table stock_movements enable row level security;
alter table staff_shifts enable row level security;
alter table staff_attendance enable row level security;
alter table audit_log enable row level security;
alter table message_templates enable row level security;
alter table message_log enable row level security;
alter table events enable row level security;
alter table event_registrations enable row level security;

create policy suppliers_read on suppliers for select using (is_staff());
create policy suppliers_write on suppliers for all using (staff_can('stock')) with check (staff_can('stock'));
create policy expenses_admin on expenses for all using (is_admin()) with check (is_admin());
create policy expenses_staff_insert on expenses for insert with check (staff_can('expenses_add'));
create policy stock_mv_read on stock_movements for select using (is_staff());
create policy shifts_read on staff_shifts for select using (is_staff());
create policy shifts_admin on staff_shifts for all using (is_admin()) with check (is_admin());
create policy att_read on staff_attendance for select using (staff_id = auth.uid() or is_admin());
create policy att_admin on staff_attendance for all using (is_admin()) with check (is_admin());
create policy audit_admin on audit_log for select using (is_admin());
create policy tpl_read on message_templates for select using (is_staff());
create policy tpl_write on message_templates for all using (staff_can('messages')) with check (staff_can('messages'));
create policy msg_read on message_log for select using (is_staff());
create policy msg_insert on message_log for insert with check (staff_can('messages'));
create policy events_read on events for select using (is_staff());
create policy events_write on events for all using (staff_can('events')) with check (staff_can('events'));
create policy evreg_read on event_registrations for select using (is_staff());
create policy evreg_write on event_registrations for all using (staff_can('events')) with check (staff_can('events'));

do $$ declare f text; begin
  foreach f in array array['staff_can(text)','stock_in(uuid,integer,numeric,uuid,boolean,payment_method,text)','stock_adjust(uuid,stock_kind,integer,text)',
    'clock_toggle()','leaderboard(timestamptz,timestamptz,integer)'] loop
    execute format('revoke execute on function %s from anon, public', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
