-- Vitrin web sitesi: içerik tabloları, "sitede göster" alanları, herkese açık RPC'ler

-- 1) Mevcut tablolara web alanları
alter table packages add column if not exists web_visible boolean not null default true,
  add column if not exists web_blurb text,
  add column if not exists web_features text[] not null default '{}',
  add column if not exists web_badge text,
  add column if not exists web_highlight boolean not null default false;
alter table products add column if not exists web_visible boolean not null default true;
alter table events add column if not exists web_visible boolean not null default true,
  add column if not exists web_registration boolean not null default true;

-- 2) İçerik tabloları
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  excerpt text,
  body text not null default '',
  cover_url text,
  published boolean not null default false,
  published_at timestamptz,
  created_by uuid references staff(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort smallint not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists gallery (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  alt text not null default '',
  sort smallint not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists web_events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('view','lead','event_reg','whatsapp')),
  path text,
  ref text,
  created_at timestamptz not null default now()
);
create index if not exists web_events_created on web_events(created_at);

alter table posts enable row level security;
alter table faqs enable row level security;
alter table gallery enable row level security;
alter table web_events enable row level security;

create or replace function can_web() returns boolean language sql stable security definer set search_path = public as
$$ select is_admin() or staff_can('web') $$;
revoke execute on function can_web() from anon;

create policy posts_staff on posts for select using (is_staff());
create policy posts_write on posts for all using (can_web()) with check (can_web());
create policy faqs_staff on faqs for select using (is_staff());
create policy faqs_write on faqs for all using (can_web()) with check (can_web());
create policy gallery_staff on gallery for select using (is_staff());
create policy gallery_write on gallery for all using (can_web()) with check (can_web());
create policy web_events_read on web_events for select using (is_staff());

-- site ayarını web yetkisi olan personel de yazabilsin (yalnızca 'site' anahtarı)
create policy settings_site_write on settings for update using (key = 'site' and can_web()) with check (key = 'site' and can_web());

-- personel yetkilerine 'web' ekle (varsayılan kapalı)
update settings set value = value || '{"web": false}'::jsonb where key = 'staff_permissions' and not value ? 'web';

-- 3) Site metinleri (panelden düzenlenir)
insert into settings(key, value) values ('site', $json${
  "hero_title": "Hedefine yol al.",
  "hero_sub": "Sessiz bir masa, düzenli bir gün, gerçek sınav provası. YKS, LGS ve KPSS'ye hazırlananlar için Ardahan'da kütüphane kafe.",
  "opening_date": null,
  "phone": "0533 656 95 75",
  "whatsapp": "905336569575",
  "address": "",
  "map_url": "",
  "instagram": "",
  "hours_weekday": "08.30–00.00",
  "hours_weekend": "09.00–00.00",
  "hours_note": "Mart–Haziran sınav döneminde 02.00'ye kadar. Son giriş kapanıştan 1 saat önce.",
  "banner": {"active": true, "label": "AÇILIŞA ÖZEL", "text": "Açılıştan önceki 30 günde alınan aylık pakette ilk ay %10 indirim.", "link_text": "Ön kayıt ol", "link": "/#onkayit", "until": null},
  "form_open": true,
  "form_note": "Açılıştan önce seni arayıp paketleri anlatalım. Ödeme kasada alınır.",
  "exams": ["YKS", "LGS", "KPSS", "ALES", "DGS", "Diğer"],
  "show_leaderboard": false,
  "show_menu": true,
  "deneme_url": "",
  "seo": {"title": "Pusula Kütüphane & Kafe · Ardahan", "description": "Ardahan'da sessiz çalışma salonu, kahve barı ve deneme kulübü. YKS, LGS ve KPSS'ye hazırlananlar için kütüphane kafe.", "image": ""}
}$json$::jsonb) on conflict (key) do nothing;

-- paketlerin web metinleri (tasarımdaki içerik)
update packages set web_blurb = 'Kapanışa kadar', web_features = array['1 çay ya da filtre kahve dahil','Odak ve Meydan''a giriş','Önce dene, sonra karar ver'] where code = 'tek_giris' and web_blurb is null;
update packages set web_blurb = 'Günü yaklaşık 167 ₺', web_badge = 'EN ÇOK SEÇİLEN', web_features = array['Sınırsız giriş, 30 gün','Her girişte ikram','Bugün kaç saat? takibi','Bar ve fotokopide üye fiyatı'] where code = 'aylik' and web_blurb is null;
update packages set web_blurb = 'Ayda 3.750 ₺ · günü yaklaşık 123 ₺', web_badge = 'GÜNLÜK EN UCUZ', web_highlight = true, web_features = array['12 ay sınırsız giriş','Toplam 30 gün dondurma hakkı','Kartla taksit','Her girişte ikram'] where code = 'yillik' and web_blurb is null;

insert into faqs(question, answer, sort)
select * from (values
 ('Masa ayırabilir miyim?','Hayır. Masalar önceden ayrılmaz; gelen yerini seçer. Doluluk yüksekken öncelik üyelerindir.',1),
 ('Burada ders anlatılıyor mu?','Hayır. Pusula bir çalışma yeridir; ders ve koçluk verilmez. Deneme kulübü yalnızca sınav uygulaması ve sonuç analizi sunar.',2),
 ('Kaçta açık?','Hafta içi 08.30–00.00, hafta sonu 09.00–00.00. Mart–Haziran sınav döneminde 02.00''ye kadar. Son giriş kapanıştan 1 saat önce.',3),
 ('Yıllık paketi taksitle alabilir miyim?','Evet. Yıllık paket kartla taksitlendirilebilir ya da aylık havaleyle ödenir.',4),
 ('Üyeliğimi dondurabilir miyim?','Yıllık pakette toplam 30 gün, en az 3 günlük parçalarla. Aylık pakette dondurma yok.',5),
 ('Kendi yiyeceğimi getirebilir miyim?','Dışarıdan yemek getirilmez; su ve kendi termosun serbest. Mola''da atıştırmalık var.',6)
) v(q,a,s) where not exists (select 1 from faqs);

-- 4) Herkese açık okuma: tek çağrıda sitenin ihtiyaç duyduğu her şey
create or replace function site_data() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  s jsonb := coalesce((select value from settings where key = 'site'), '{}'::jsonb);
  wk timestamptz := (date_trunc('week', (now() at time zone 'Europe/Istanbul')) at time zone 'Europe/Istanbul');
  lb jsonb := '[]'::jsonb;
begin
  if coalesce((s->>'show_leaderboard')::boolean, false) then
    select coalesce(jsonb_agg(x order by x.minutes desc), '[]') into lb from (
      select split_part(m.full_name, ' ', 1) || ' ' || left(split_part(m.full_name, ' ', array_length(string_to_array(m.full_name, ' '), 1)), 1) || '.' as name,
             m.exam::text as exam,
             round(sum(extract(epoch from (coalesce(v.checked_out_at, now()) - greatest(v.checked_in_at, wk)))) / 60)::int as minutes
      from visits v join members m on m.id = v.member_id
      where m.ranking_consent and coalesce(v.checked_out_at, now()) > wk
      group by m.id order by 3 desc limit 5) x;
  end if;
  return jsonb_build_object(
    'site', s,
    'capacity', (select value from settings where key = 'capacity'),
    'discounts', (select value from settings where key = 'discounts'),
    'packages', (select coalesce(jsonb_agg(jsonb_build_object('code', code, 'name', name, 'kind', kind, 'price', price, 'duration_days', duration_days,
        'freeze_days', freeze_days, 'max_installments', max_installments, 'blurb', web_blurb, 'features', web_features, 'badge', web_badge, 'highlight', web_highlight) order by sort), '[]')
      from packages where on_sale and web_visible),
    'menu', case when coalesce((s->>'show_menu')::boolean, true) then (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'category', category, 'price', price, 'member_price', member_price, 'unit', unit) order by sort), '[]')
      from products where on_sale and web_visible) else '[]'::jsonb end,
    'events', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'title', e.title, 'kind', e.kind, 'starts_at', e.starts_at, 'ends_at', e.ends_at, 'location', e.location,
        'description', e.description, 'capacity', e.capacity, 'registration', e.web_registration,
        'left', case when e.capacity is null then null else greatest(e.capacity - (select count(*) from event_registrations r where r.event_id = e.id), 0) end) order by e.starts_at), '[]')
      from events e where e.web_visible and not e.cancelled and e.starts_at > now() and e.starts_at < now() + interval '60 days'),
    'faqs', (select coalesce(jsonb_agg(jsonb_build_object('q', question, 'a', answer) order by sort), '[]') from faqs where published),
    'gallery', (select coalesce(jsonb_agg(jsonb_build_object('url', url, 'alt', alt) order by sort), '[]') from gallery where published),
    'posts', (select coalesce(jsonb_agg(x), '[]') from (select slug, title, excerpt, cover_url, published_at from posts where published order by published_at desc limit 6) x),
    'leaderboard', lb
  );
end $$;

create or replace function site_post(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('slug', slug, 'title', title, 'excerpt', excerpt, 'body', body, 'cover_url', cover_url, 'published_at', published_at)
  from posts where slug = p_slug and published
$$;

create or replace function site_posts() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x), '[]') from (select slug, title, excerpt, cover_url, published_at from posts where published order by published_at desc limit 100) x
$$;

-- 5) Siteden etkinlik kaydı
create or replace function web_register_event(p_event uuid, p_name text, p_phone text, p_kvkk boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e events; v_phone text := right(regexp_replace(coalesce(p_phone,''), '\D', '', 'g'), 10); n int;
begin
  if not p_kvkk then raise exception 'KVKK onayı gerekli'; end if;
  if length(trim(coalesce(p_name,''))) < 3 then raise exception 'Ad soyad gerekli'; end if;
  if length(v_phone) <> 10 then raise exception 'Telefon 10 haneli olmalı'; end if;
  select * into e from events where id = p_event for update;
  if e.id is null or e.cancelled or not e.web_visible or not e.web_registration or e.starts_at <= now() then
    raise exception 'Bu etkinliğe kayıt alınmıyor'; end if;
  if exists (select 1 from event_registrations r left join members m on m.id = r.member_id
             where r.event_id = e.id and coalesce(r.phone, m.phone) = v_phone) then
    return jsonb_build_object('ok', true, 'duplicate', true); end if;
  select count(*) into n from event_registrations where event_id = e.id;
  if e.capacity is not null and n >= e.capacity then raise exception 'Kontenjan doldu'; end if;
  insert into event_registrations(event_id, name, phone) values (e.id, left(trim(p_name), 80), v_phone);
  insert into web_events(kind, path, ref) values ('event_reg', '/etkinlikler', e.id::text);
  return jsonb_build_object('ok', true);
end $$;

-- 6) Basit, kişisel veri tutmayan ziyaret sayacı
create or replace function web_track(p_kind text, p_path text, p_ref text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_kind not in ('view','lead','whatsapp') then return; end if;
  insert into web_events(kind, path, ref) values (p_kind, left(p_path, 120), left(nullif(p_ref, ''), 120));
end $$;

grant execute on function site_data(), site_post(text), site_posts(), web_register_event(uuid, text, text, boolean), web_track(text, text, text) to anon, authenticated;

-- 7) Görseller için herkese açık depolama alanı
insert into storage.buckets(id, name, public) values ('site', 'site', true) on conflict (id) do nothing;
create policy site_upload on storage.objects for insert to authenticated with check (bucket_id = 'site' and public.can_web());
create policy site_update on storage.objects for update to authenticated using (bucket_id = 'site' and public.can_web());
create policy site_delete on storage.objects for delete to authenticated using (bucket_id = 'site' and public.can_web());

-- 8) İşlem geçmişi
create trigger audit_posts after insert or update or delete on posts for each row execute function audit_trg();
create trigger audit_faqs after insert or update or delete on faqs for each row execute function audit_trg();
create trigger audit_gallery after insert or update or delete on gallery for each row execute function audit_trg();
