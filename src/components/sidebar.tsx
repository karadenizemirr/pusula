"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, ScanLine, Users, CalendarClock, Lock, ListChecks, Package, BarChart3, Settings,
  LogOut, Menu, X, Search, QrCode, ShoppingBasket, Inbox, Receipt, CalendarCheck2, Vault, Coffee, Calculator, TrendingUp, Boxes, UserCog, ScrollText, Megaphone, CalendarHeart, Trophy, Globe, Newspaper, HelpCircle, Images, Tags, Armchair,
} from "lucide-react";

const GROUPS = [
  { title: "Operasyon", items: [
    { href: "/", label: "Bugün", icon: LayoutDashboard },
    { href: "/kasa", label: "Giriş-çıkış", icon: ScanLine },
    { href: "/masalar", label: "Masa rezervasyonu", icon: Armchair },
    { href: "/adisyon", label: "Adisyon", icon: ShoppingBasket },
    { href: "/uyeler", label: "Üyeler", icon: Users },
    { href: "/on-kayitlar", label: "Ön kayıtlar", icon: Inbox },
  ] },
  { title: "Finans", items: [
    { href: "/satislar", label: "Satışlar", icon: Receipt },
    { href: "/tahsilatlar", label: "Tahsilatlar", icon: CalendarCheck2 },
    { href: "/gun-sonu", label: "Gün sonu", icon: Vault },
    { href: "/giderler", label: "Giderler", icon: Calculator },
    { href: "/kar-zarar", label: "Kâr-zarar", icon: TrendingUp },
  ] },
  { title: "Mekân", items: [
    { href: "/stok", label: "Stok", icon: Boxes },
    { href: "/dolaplar", label: "Dolaplar", icon: Lock },
    { href: "/rezervasyonlar", label: "Rota odası", icon: CalendarClock },
    { href: "/kontrol", label: "Kontrol listesi", icon: ListChecks },
  ] },
  { title: "Topluluk", items: [
    { href: "/mesajlar", label: "Mesajlar", icon: Megaphone },
    { href: "/etkinlikler", label: "Etkinlikler", icon: CalendarHeart },
    { href: "/siralama", label: "Sıralama", icon: Trophy },
  ] },
  { title: "Web sitesi", items: [
    { href: "/web", label: "Site ayarları", icon: Globe },
    { href: "/web/duyurular", label: "Blog ve duyurular", icon: Newspaper },
    { href: "/web/sss", label: "SSS", icon: HelpCircle },
    { href: "/web/galeri", label: "Galeri", icon: Images },
    { href: "/web/paketler", label: "Fiyat ve menü", icon: Tags },
  ] },
  { title: "Yönetim", items: [
    { href: "/personel", label: "Personel", icon: UserCog },
    { href: "/paketler", label: "Paketler", icon: Package },
    { href: "/urunler", label: "Ürünler", icon: Coffee },
    { href: "/raporlar", label: "Raporlar", icon: BarChart3 },
    { href: "/islem-gecmisi", label: "İşlem geçmişi", icon: ScrollText },
    { href: "/ayarlar", label: "Ayarlar", icon: Settings },
  ] },
];
const TITLES: [string, string][] = [["/kasa", "Giriş-çıkış"], ["/adisyon", "Adisyon"], ["/paket-sat", "Paket satışı"], ["/uyeler", "Üyeler"], ["/on-kayitlar", "Ön kayıtlar"], ["/satislar", "Satışlar"], ["/tahsilatlar", "Tahsilatlar"], ["/gun-sonu", "Gün sonu"], ["/rezervasyonlar", "Rota odası"], ["/masalar", "Masa rezervasyonu"], ["/dolaplar", "Dolaplar"], ["/kontrol", "Kontrol listesi"], ["/paketler", "Paketler"], ["/urunler", "Ürünler"], ["/raporlar", "Raporlar"], ["/ayarlar", "Ayarlar"], ["/giderler", "Giderler"], ["/kar-zarar", "Kâr-zarar"], ["/stok", "Stok"], ["/mesajlar", "Mesajlar"], ["/etkinlikler", "Etkinlikler"], ["/siralama", "Sıralama"], ["/personel", "Personel"], ["/islem-gecmisi", "İşlem geçmişi"], ["/web/duyurular", "Blog ve duyurular"], ["/web/sss", "SSS"], ["/web/galeri", "Galeri"], ["/web/paketler", "Fiyat ve menü"], ["/web", "Web sitesi"]];

type Occ = { inside: number; total: number; pct: number; odak: number; meydan: number; capOdak: number; capMeydan: number };

export function Shell({ name, role, occ, onShift, clockAction, children }: { name: string; role: string; occ: Occ; onShift: string | null; clockAction: () => Promise<void>; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (h: string) => (h === "/" ? path === "/" : h === "/web" ? path === "/web" : path.startsWith(h) || (h === "/uyeler" && path.startsWith("/paket-sat")));
  const title = path === "/" ? "Bugün" : TITLES.find(([p]) => path.startsWith(p))?.[1] ?? "Panel";
  const initials = name.split(" ").map((s) => s[0]).slice(0, 2).join("");
  const occTone = occ.pct >= 90 ? "bg-bad" : occ.pct >= 70 ? "bg-[#E0A100]" : "bg-ok";

  const nav = (
    <nav aria-label="Ana menü" className="flex h-full flex-col gap-4 px-3 pb-3 pt-5">
      <div className="flex items-center justify-between px-2">
        <Image src="/logo-beyaz.svg" alt="Pusula" width={124} height={29} priority />
        <button className="rounded-lg p-1.5 text-[#B9BCC8] hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)} aria-label="Menüyü kapat"><X size={18} /></button>
      </div>
      <div className="-mx-1 flex flex-1 flex-col gap-3.5 overflow-y-auto px-1 [scrollbar-width:thin]">
        {GROUPS.map((g) => (
          <div key={g.title} className="flex flex-col gap-0.5">
            <span className="px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#6E7183]">{g.title}</span>
            {g.items.map((n) => {
              const on = active(n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
                  className={`group relative flex items-center gap-3 rounded-xl px-3 py-[6px] text-[13.5px] transition-colors ${on ? "bg-white/[0.08] font-semibold text-white" : "font-medium text-[#A9ACBA] hover:bg-white/[0.04] hover:text-white"}`}>
                  {on && <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-accent" aria-hidden="true" />}
                  <n.icon size={17} className={on ? "text-accent" : "text-[#6E7183] group-hover:text-[#A9ACBA]"} aria-hidden="true" />
                  {n.label}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-white/[0.05] p-3">
        <div className="flex items-center justify-between text-[12px] font-semibold text-[#A9ACBA]"><span>Şu an içeride</span><span className="flex items-center gap-1.5"><span className={`size-1.5 animate-pulse rounded-full ${occTone}`} aria-hidden="true" />Canlı</span></div>
        <div className="tnum mt-1 text-[22px] font-semibold text-white">{occ.inside}<span className="text-[14px] font-medium text-[#6E7183]"> / {occ.total}</span></div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${occTone}`} style={{ width: `${Math.min(100, occ.pct)}%` }} /></div>
        <div className="tnum mt-2 flex justify-between text-[11.5px] text-[#8A8D9C]"><span>Odak {occ.odak}/{occ.capOdak}</span><span>Meydan {occ.meydan}/{occ.capMeydan}</span></div>
      </div>
      <form action="/auth/cikis" method="post" className="flex items-center gap-3 rounded-2xl px-2 py-1.5">
        <div className="flex size-9 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-night" aria-hidden="true">{initials}</div>
        <div className="flex flex-1 flex-col leading-tight">
          <span className="text-[13.5px] font-semibold text-white">{name}</span>
          <span className="text-[12px] text-[#8A8D9C]">{role === "admin" ? "Yönetici" : "Personel"}</span>
        </div>
        <button className="rounded-lg p-2 text-[#8A8D9C] hover:bg-white/10 hover:text-white" aria-label="Çıkış yap" title="Çıkış yap"><LogOut size={17} /></button>
      </form>
    </nav>
  );

  return (
    <div className="min-h-screen lg:pl-64 print:pl-0">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-night lg:block print:!hidden">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-night/50 backdrop-blur-[2px]" aria-label="Menüyü kapat" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 bg-night shadow-pop">{nav}</aside>
        </div>
      )}
      <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button className="rounded-lg p-2 text-muted hover:bg-soft lg:hidden" onClick={() => setOpen(true)} aria-label="Menüyü aç"><Menu size={20} /></button>
          <span className="text-[15px] font-semibold">{title}</span>
          <form action="/uyeler" className="ml-auto hidden max-w-md flex-1 md:block" role="search">
            <label className="relative block">
              <span className="sr-only">Üye ara</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden="true" />
              <input name="q" placeholder="Üye ara: ad, telefon, üye no" className="h-10 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-[14px] outline-none transition placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10" />
            </label>
          </form>
          <div className={`tnum hidden items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-[13px] font-semibold sm:flex ${"md:ml-0"} ml-auto`}>
            <span className={`size-2 rounded-full ${occTone}`} aria-hidden="true" />%{occ.pct} dolu
          </div>
          <form action={clockAction} className="hidden sm:block"><button title={onShift ? "Mesaiyi bitir" : "Mesaiye başla"} className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold ${onShift ? "border-ok/30 bg-ok-tint text-ok" : "border-line bg-white text-muted hover:text-ink"}`}><span className={`size-2 rounded-full ${onShift ? "bg-ok" : "bg-subtle"}`} aria-hidden="true" />{onShift ? `Mesaide · ${onShift}` : "Mesaiye başla"}</button></form>
          <Link href="/kasa" className="ml-auto inline-flex h-10 sm:ml-0 items-center gap-2 rounded-xl bg-brand px-3.5 text-[14px] font-semibold text-white hover:bg-brand-dark"><QrCode size={16} aria-hidden="true" /><span className="hidden sm:inline">QR okut</span></Link>
        </div>
      </header>
      <main className="fade-in mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
