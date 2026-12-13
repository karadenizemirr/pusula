-- Pusula'da satılan dijital eğitim paketleri (ÜçDörtBeş All Star, Kunduz…)
create table public.digital_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name text not null,
  tagline text,
  description text,
  logo_url text,
  color text not null default '#2F5BFF' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  audience text[] not null default '{}',
  features text[] not null default '{}',
  price numeric(10,2) check (price is null or price >= 0),
  price_note text,
  website text,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.digital_products enable row level security;
create policy dp_read on public.digital_products for select to authenticated using (is_staff());
create policy dp_write on public.digital_products for all to authenticated using (can_web()) with check (can_web());
create trigger digital_products_audit after insert or update or delete on public.digital_products for each row execute function audit_trg();
create or replace function public.dp_touch() returns trigger language plpgsql set search_path = public as $$ begin new.updated_at := now(); return new; end $$;
create trigger digital_products_touch before update on public.digital_products for each row execute function dp_touch();

create or replace function public.site_digital() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'name', name, 'tagline', tagline, 'description', description, 'logo', logo_url, 'color', color,
    'audience', audience, 'features', features, 'price', price, 'price_note', price_note, 'website', website) order by sort, name), '[]'::jsonb)
  from digital_products where active;
$$;
grant execute on function public.site_digital() to anon, authenticated;

insert into public.digital_products (slug, name, tagline, description, color, audience, features, price_note, website, sort) values
('allstar', 'ÜçDörtBeş All Star', 'Kitap + video + uygulama, tek sistemde YKS ve LGS hazırlığı',
 'Konu anlatım kitapları ve ödev kitapçıkları, dijital uygulamayla birlikte çalışır: çalıştığın konunun videosu, sorusu ve analizi aynı yerde. Kitaplarını Pusula''da teslim alır, masanda çalışırsın.',
 '#0055FF', '{YKS,TYT,AYT,LGS}',
 '{"31 konu anlatım + 31 ödev kitabı","60+ öğretmenden 30.000+ video ders","Soru pratiği, hata ve kayıp puan analizi","Akıllı ödevlendirme ve denemeler","Mobil ve web uygulaması","Kitap teslimi Pusula''da"}',
 'Kurum fiyatı için sorun', 'https://www.ucdortbesallstar.com', 1),
('kunduz', 'Kunduz', '7/24 soru çözümü, birebir koçluk ve canlı dersler',
 'Takıldığın soruyu fotoğrafla, eğitmen çözümü dakikalar içinde gelsin. Haftalık birebir koçluk, canlı grup dersleri ve konu videolarıyla Pusula''daki çalışma saatlerin boşa gitmez.',
 '#6D3DF5', '{YKS,LGS,KPSS,"4-11. sınıf"}',
 '{"7/24 eğitmenle soru çözümü","Haftalık birebir koçluk","Canlı grup dersleri","7.000+ konu videosu","Kişiye özel soru bankası","Veliye WhatsApp gelişim raporu"}',
 'Kurum fiyatı için sorun', 'https://kunduz.com/tr/', 2);
