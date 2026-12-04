-- Pusula: blog + duyuru ayrımı, etkileşim (görüntülenme, beğeni, paylaşım), etkinlik sayfası verisi

alter table posts add column if not exists kind text not null default 'duyuru' check (kind in ('blog','duyuru'));
alter table posts add column if not exists category text;
alter table posts add column if not exists pinned boolean not null default false;
alter table posts add column if not exists event_id uuid references events(id) on delete set null;
alter table posts add column if not exists views int not null default 0;
alter table posts add column if not exists likes int not null default 0;
alter table events add column if not exists cover_url text;

alter table web_events drop constraint if exists web_events_kind_check;
alter table web_events add constraint web_events_kind_check check (kind in ('view','lead','event_reg','whatsapp','share','like','reservation'));

-- okuma süresi (dk): ~180 kelime/dk
create or replace function post_minutes(b text) returns int language sql immutable as $$
  select greatest(1, ceil(coalesce(array_length(regexp_split_to_array(trim(coalesce(b,'')), '\s+'), 1), 0) / 180.0))::int
$$;

create or replace function post_card(p posts) returns jsonb language sql stable as $$
  select jsonb_build_object('slug', p.slug, 'title', p.title, 'excerpt', p.excerpt, 'cover_url', p.cover_url, 'published_at', p.published_at,
    'kind', p.kind, 'category', p.category, 'pinned', p.pinned, 'minutes', post_minutes(p.body), 'likes', p.likes, 'views', p.views)
$$;

create or replace function event_card(e events) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', e.id, 'title', e.title, 'kind', e.kind, 'starts_at', e.starts_at, 'ends_at', e.ends_at, 'location', e.location,
    'description', e.description, 'capacity', e.capacity, 'registration', e.web_registration, 'cover_url', e.cover_url,
    'registered', (select count(*) from event_registrations r where r.event_id = e.id),
    'left', case when e.capacity is null then null else greatest(e.capacity - (select count(*) from event_registrations r where r.event_id = e.id), 0) end)
$$;

drop function if exists site_posts();
create or replace function site_posts(p_kind text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(post_card(p) order by p.pinned desc, p.published_at desc), '[]')
  from (select * from posts where published and (p_kind is null or kind = p_kind) order by pinned desc, published_at desc limit 100) p
$$;

create or replace function site_post(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select post_card(p) || jsonb_build_object('body', p.body,
    'event', (select event_card(e) from events e where e.id = p.event_id and e.web_visible and not e.cancelled),
    'related', (select coalesce(jsonb_agg(post_card(q) order by (q.category is not distinct from p.category) desc, q.published_at desc), '[]')
                from (select * from posts q where q.published and q.kind = p.kind and q.id <> p.id order by (q.category is not distinct from p.category) desc, q.published_at desc limit 3) q))
  from posts p where p.slug = p_slug and p.published
$$;

create or replace function site_events() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'upcoming', (select coalesce(jsonb_agg(event_card(e) order by e.starts_at), '[]') from events e where e.web_visible and not e.cancelled and coalesce(e.ends_at, e.starts_at) > now()),
    'past', (select coalesce(jsonb_agg(event_card(e) order by e.starts_at desc), '[]') from (select * from events e where e.web_visible and not e.cancelled and coalesce(e.ends_at, e.starts_at) <= now() order by starts_at desc limit 12) e),
    'news', (select coalesce(jsonb_agg(post_card(p) order by p.pinned desc, p.published_at desc), '[]') from (select * from posts where published and kind = 'duyuru' order by pinned desc, published_at desc limit 20) p))
$$;

-- etkileşim: görüntülenme ve beğeni (beğeni tarayıcıda tek seferle sınırlanır)
create or replace function web_post_view(p_slug text) returns void language sql security definer set search_path = public as $$
  update posts set views = views + 1 where slug = p_slug and published
$$;
create or replace function web_post_like(p_slug text, p_on boolean default true) returns int language sql security definer set search_path = public as $$
  update posts set likes = greatest(0, likes + case when p_on then 1 else -1 end) where slug = p_slug and published returning likes
$$;

-- site_data: yazılar kart biçiminde, etkinlikler kayıt sayısı ve kapakla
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
    'events', (select coalesce(jsonb_agg(event_card(e) order by e.starts_at), '[]')
      from events e where e.web_visible and not e.cancelled and e.starts_at > now() and e.starts_at < now() + interval '60 days'),
    'faqs', (select coalesce(jsonb_agg(jsonb_build_object('q', question, 'a', answer) order by sort), '[]') from faqs where published),
    'gallery', (select coalesce(jsonb_agg(jsonb_build_object('url', url, 'alt', alt) order by sort), '[]') from gallery where published),
    'posts', (select coalesce(jsonb_agg(post_card(p) order by p.pinned desc, p.published_at desc), '[]') from (select * from posts where published order by pinned desc, published_at desc limit 9) p),
    'leaderboard', lb
  );
end $$;

grant execute on function site_posts(text), site_post(text), site_events(), web_post_view(text), web_post_like(text, boolean), site_data() to anon, authenticated;

create or replace function web_track(p_kind text, p_path text, p_ref text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_kind not in ('view','lead','whatsapp','share','like') then return; end if;
  insert into web_events(kind, path, ref) values (p_kind, left(p_path, 120), left(nullif(p_ref, ''), 120));
end $$;
