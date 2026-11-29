# Pusula Panel

Pusula Kütüphane & Kafe yönetim paneli: üyeler, paket satışı, QR ile giriş-çıkış, doluluk.

**Yığın:** Next.js 15 (App Router) · Supabase (Postgres, Auth, RLS) · Tailwind CSS 4 · Vercel

## Kurulum

```bash
npm install
cp .env.example .env.local   # Supabase URL ve publishable key
npm run dev
```

## Veritabanı

Şema `supabase/migrations/` altında. Supabase projesine uygulanmış durumda (`lyjwflzlqbefpcbslurw`, Frankfurt).

- `members`, `memberships` (paket satışları), `visits` (giriş-çıkış), `freezes`, `packages`, `lockers`, `room_bookings`, `member_notes`, `checklist_runs`, `settings`, `staff`
- `member_overview` görünümü: üyenin aktif paketi, kalan gün, durum etiketi
- `occupancy_now` görünümü: salon bazında anlık doluluk
- `check_in_out(kod, salon)`: kasada QR / üye no / telefon ile giriş-çıkış
- `close_open_visits()`: gece açık kalan girişleri kapatır (cron ile çalıştırılacak)

Tüm tablolarda RLS açık. Okuma ve günlük işlemler personel (`staff.role in ('admin','staff')`), fiyat değişikliği, silme ve iade yalnızca yönetici.

## Personel ekleme

1. Supabase › Authentication › Users › **Add user** ile e-posta ve şifre oluşturun.
2. SQL Editor'da:

```sql
insert into staff (id, full_name, role)
select id, 'Ad Soyad', 'admin'   -- ya da 'staff'
from auth.users where email = 'kisi@ornek.com';
```

## Kasa ve QR

- Üye QR içeriği: `P:<qr_secret>`. Üye detay sayfasında görünür, kart kaybında yenilenir.
- Tek giriş bileti: satışta üretilen `ticket_code`.
- USB/Bluetooth QR okuyucu klavye gibi çalışır; Kasa sayfasındaki kutu otomatik odaklanır.

## Menüler

Bugün · Kasa · Üyeler · Rezervasyonlar (Rota odası) · Dolaplar · Kontrol listesi · Paketler · Raporlar · Ayarlar (kapasite, personel)

Personel, Ayarlar › Personel bölümünden e-postayla eklenir (hesap önce Supabase Authentication'da açılmış olmalı).

## Yol haritası

- [ ] WhatsApp otomatik hatırlatmalar (şu an wa.me bağlantısı)
- [ ] Üye uygulaması (PWA) · değişen QR
- [ ] Web sitesi ve ön kayıt formu
