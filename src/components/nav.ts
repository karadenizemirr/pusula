import {
  LayoutDashboard, ScanLine, Users, CalendarClock, Lock, ListChecks, Package, BarChart3, Settings,
  ShoppingBasket, Inbox, Receipt, CalendarCheck2, Vault, Coffee, Calculator, TrendingUp, Boxes, UserCog, ScrollText,
  Megaphone, CalendarHeart, CalendarRange, Trophy, Globe, Newspaper, HelpCircle, Images, Tags, Armchair, Laptop, type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; keys?: string; admin?: boolean };
export type NavGroup = { title: string; items: NavItem[] };

/** Her gün kullanılanlar: menünün en üstünde hep açık */
export const DAILY: NavItem[] = [
  { href: "/", label: "Bugün", icon: LayoutDashboard, keys: "ana sayfa özet panel" },
  { href: "/kasa", label: "Giriş-çıkış", icon: ScanLine, keys: "kasa qr okut tek giriş bilet" },
  { href: "/uyeler", label: "Üyeler", icon: Users, keys: "üye liste ara" },
  { href: "/adisyon", label: "Adisyon", icon: ShoppingBasket, keys: "satış kahve bar ürün" },
  { href: "/masalar", label: "Masa rezervasyonu", icon: Armchair, keys: "masa koltuk rezervasyon" },
];

/** Geri kalanlar: açılır kapanır gruplar */
export const GROUPS: NavGroup[] = [
  { title: "Para", items: [
    { href: "/satislar", label: "Satışlar", icon: Receipt, keys: "paket satış geçmişi iade" },
    { href: "/tahsilatlar", label: "Tahsilatlar", icon: CalendarCheck2, keys: "taksit borç ödeme" },
    { href: "/gun-sonu", label: "Gün sonu", icon: Vault, keys: "kasa kapanış vardiya" },
    { href: "/giderler", label: "Giderler", icon: Calculator, keys: "fatura kira tedarikçi" },
    { href: "/kar-zarar", label: "Kâr-zarar", icon: TrendingUp, keys: "gelir gider rapor" },
  ] },
  { title: "Müşteri", items: [
    { href: "/on-kayitlar", label: "Ön kayıtlar", icon: Inbox, keys: "aday lead form site" },
    { href: "/mesajlar", label: "Mesajlar", icon: Megaphone, keys: "whatsapp sms şablon" },
    { href: "/denemeler", label: "Deneme takvimi", icon: CalendarRange, keys: "deneme sınav tyt ayt lgs kpss yayın takvim" },
    { href: "/etkinlikler", label: "Etkinlikler", icon: CalendarHeart, keys: "söyleşi kayıt etkinlik" },
    { href: "/siralama", label: "Sıralama", icon: Trophy, keys: "liderlik çalışma süresi" },
  ] },
  { title: "Mekân", items: [
    { href: "/stok", label: "Stok", icon: Boxes, keys: "envanter sayım" },
    { href: "/dolaplar", label: "Dolaplar", icon: Lock, keys: "dolap kilit" },
    { href: "/rezervasyonlar", label: "Odalar", icon: CalendarClock, keys: "oda rezervasyon kapsül rota saatlik kiralama" },
    { href: "/kontrol", label: "Kontrol listesi", icon: ListChecks, keys: "açılış kapanış temizlik" },
  ] },
  { title: "Web sitesi", items: [
    { href: "/web", label: "Site ayarları", icon: Globe, keys: "hero banner duyuru şeridi" },
    { href: "/web/duyurular", label: "Blog ve duyurular", icon: Newspaper, keys: "yazı haber" },
    { href: "/web/sss", label: "SSS", icon: HelpCircle, keys: "soru cevap" },
    { href: "/web/galeri", label: "Galeri", icon: Images, keys: "fotoğraf görsel" },
    { href: "/web/paketler", label: "Fiyat ve menü", icon: Tags, keys: "site fiyat" },
    { href: "/web/dijital", label: "Dijital paketler", icon: Laptop, keys: "kunduz all star üçdörtbeş dijital ürün logo" },
  ] },
  { title: "Yönetim", items: [
    { href: "/paketler", label: "Paketler", icon: Package, keys: "fiyat üyelik tanımla" },
    { href: "/urunler", label: "Ürünler", icon: Coffee, keys: "menü ürün fiyat" },
    { href: "/personel", label: "Personel", icon: UserCog, keys: "çalışan mesai yetki" },
    { href: "/raporlar", label: "Raporlar", icon: BarChart3, keys: "istatistik analiz" },
    { href: "/islem-gecmisi", label: "İşlem geçmişi", icon: ScrollText, keys: "log kayıt denetim" },
    { href: "/ayarlar", label: "Ayarlar", icon: Settings, keys: "indirim tavan saat" },
  ] },
];

export const ALL_PAGES: NavItem[] = [...DAILY, ...GROUPS.flatMap((g) => g.items), { href: "/paket-sat", label: "Paket satışı", icon: Package, keys: "sat yenile" }];

export const titleOf = (path: string) =>
  path === "/" ? "Bugün" : [...ALL_PAGES].filter((p) => p.href !== "/").sort((a, b) => b.href.length - a.href.length).find((p) => path.startsWith(p.href))?.label ?? "Panel";

/** Türkçe karakterleri sadeleştirerek arama */
export const norm = (s: string) => s.toLocaleLowerCase("tr").replace(/[ığüşöçâî]/g, (c) => ({ ı: "i", ğ: "g", ü: "u", ş: "s", ö: "o", ç: "c", â: "a", î: "i" })[c] ?? c);
