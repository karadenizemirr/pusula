-- Deneme takvimi: yayınlar, denemeler ve web'den kayıtlar
-- Panelde yönetilir (yönetici ya da web yetkisi olan personel), sitede /deneme-takvimi sayfasında yayınlanır.

create table if not exists publishers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) >= 2),
  logo_url text,
  website text,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  publisher_id uuid references publishers(id) on delete set null,
  title text,
  exam_type text not null check (exam_type in ('TYT', 'AYT', 'YDT', 'LGS', 'KPSS', 'ARA')),
  grades text[] not null default '{}' check (grades <@ array['4','5','6','7','8','9','10','11','12','mezun']),
  exam_date date not null,
  start_time time not null default '10:00',
  duration_min int not null default 165 check (duration_min between 15 and 600),
  hall text not null default 'meydan' check (hall in ('meydan', 'odak', 'ikisi')),
  fee numeric(10,2) check (fee is null or fee >= 0),
  capacity int check (capacity is null or capacity > 0),
  registration_open boolean not null default true,
  published boolean not null default true,
  status text not null default 'planned' check (status in ('planned', 'done', 'cancelled')),
  note text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists exams_date_idx on exams (exam_date);

create table if not exists exam_registrations (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams(id) on delete cascade,
  full_name text not null,
  phone text not null check (phone ~ '^\d{10}$'),
  grade text,
  member_id uuid references members(id) on delete set null,
  source text not null default 'web' check (source in ('web', 'panel')),
  attended boolean not null default false,
  created_at timestamptz not null default now(),
  unique (exam_id, phone)
);
create index if not exists exam_reg_exam_idx on exam_registrations (exam_id);

alter table publishers enable row level security;
alter table exams enable row level security;
alter table exam_registrations enable row level security;

-- Personel görür; yönetici ya da web yetkilisi düzenler. Kayıt listesini tüm personel yönetebilir (kasada yoklama).
create policy publishers_read on publishers for select using (is_staff());
create policy publishers_write on publishers for all using (can_web()) with check (can_web());
create policy exams_read on exams for select using (is_staff());
create policy exams_write on exams for all using (can_web()) with check (can_web());
create policy exam_reg_read on exam_registrations for select using (is_staff());
create policy exam_reg_write on exam_registrations for all using (is_staff()) with check (is_staff());

create trigger audit_publishers after insert or update or delete on publishers for each row execute function audit_trg();
create trigger audit_exams after insert or update or delete on exams for each row execute function audit_trg();

create or replace function exams_touch() returns trigger language plpgsql set search_path = public as $$ begin new.updated_at := now(); return new; end $$;
create trigger exams_touch before update on exams for each row execute function exams_touch();

-- Kayıt bir üyeye aitse eşleştir (telefon üzerinden)
create or replace function exam_reg_match() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.member_id is null then select id into new.member_id from members where phone = new.phone limit 1; end if;
  return new;
end $$;
create trigger exam_reg_match before insert on exam_registrations for each row execute function exam_reg_match();
revoke execute on function exam_reg_match() from anon, authenticated, public;

alter table web_events drop constraint if exists web_events_kind_check;
alter table web_events add constraint web_events_kind_check
  check (kind = any (array['view','lead','event_reg','whatsapp','share','like','reservation','exam_reg']));

-- Site: yaklaşan (ve son 30 günün) yayınlanmış denemeleri
create or replace function site_exams() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'date', x->>'time'), '[]'::jsonb) from (
    select jsonb_build_object(
      'id', e.id, 'title', e.title, 'type', e.exam_type, 'grades', to_jsonb(e.grades),
      'date', e.exam_date, 'time', to_char(e.start_time, 'HH24:MI'), 'duration', e.duration_min,
      'hall', e.hall, 'fee', e.fee, 'capacity', e.capacity, 'status', e.status, 'note', e.note,
      'open', e.registration_open and e.status = 'planned' and e.exam_date >= (local_now())::date,
      'registered', (select count(*) from exam_registrations r where r.exam_id = e.id),
      'publisher', case when p.id is null then null else jsonb_build_object('name', p.name, 'logo', p.logo_url, 'website', p.website) end
    ) as x
    from exams e left join publishers p on p.id = e.publisher_id
    where e.published and e.exam_date >= (local_now())::date - 30
  ) t
$$;
grant execute on function site_exams() to anon, authenticated;

-- Site: deneme kaydı (kontenjan ve tekrar kontrolüyle)
create or replace function web_register_exam(p_exam uuid, p_name text, p_phone text, p_grade text default null, p_kvkk boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e exams; v_phone text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10); n int;
begin
  if not coalesce(p_kvkk, false) then raise exception 'KVKK onayı gerekli'; end if;
  if length(trim(coalesce(p_name, ''))) < 3 then raise exception 'Ad soyad gerekli'; end if;
  if length(v_phone) <> 10 then raise exception 'Telefon 10 haneli olmalı'; end if;
  select * into e from exams where id = p_exam for update;
  if e.id is null or not e.published or not e.registration_open or e.status <> 'planned' or e.exam_date < (local_now())::date then
    raise exception 'Bu denemeye kayıt alınmıyor'; end if;
  if p_grade is not null and p_grade <> '' and cardinality(e.grades) > 0 and not (p_grade = any(e.grades)) then
    raise exception 'Bu deneme seçtiğiniz sınıf için değil'; end if;
  if exists (select 1 from exam_registrations where exam_id = e.id and phone = v_phone) then
    return jsonb_build_object('ok', true, 'duplicate', true); end if;
  select count(*) into n from exam_registrations where exam_id = e.id;
  if e.capacity is not null and n >= e.capacity then raise exception 'Kontenjan doldu'; end if;
  insert into exam_registrations(exam_id, full_name, phone, grade, source) values (e.id, left(trim(p_name), 80), v_phone, nullif(p_grade, ''), 'web');
  insert into web_events(kind, path, ref) values ('exam_reg', '/deneme-takvimi', e.id::text);
  return jsonb_build_object('ok', true, 'remaining', case when e.capacity is null then null else e.capacity - n - 1 end);
end $$;
grant execute on function web_register_exam(uuid, text, text, text, boolean) to anon, authenticated;
