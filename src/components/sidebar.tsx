"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, LayoutDashboard, LogOut, Menu, QrCode, ScanLine, Users, X } from "lucide-react";
import { DAILY, GROUPS, titleOf, type NavItem } from "./nav";
import { ToastProvider } from "./overlay";
import { QuickButton, QuickProvider, SearchButton, useQuick } from "./quick";

type Occ = { inside: number; total: number; pct: number; odak: number; meydan: number; capOdak: number; capMeydan: number };

const isActive = (path: string, h: string) =>
  h === "/" ? path === "/" : h === "/web" ? path === "/web" : path.startsWith(h) || (h === "/uyeler" && path.startsWith("/paket-sat"));

function Item({ n, path }: { n: NavItem; path: string }) {
  const on = isActive(path, n.href);
  return (
    <Link href={n.href} aria-current={on ? "page" : undefined}
      className={`group relative flex min-h-10 items-center gap-3 rounded-xl px-3 text-[14px] transition-colors ${on ? "bg-white/[0.09] font-semibold text-white" : "font-medium text-[#A9ACBA] hover:bg-white/[0.04] hover:text-white"}`}>
      {on && <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-accent" aria-hidden="true" />}
      <n.icon size={18} className={on ? "text-accent" : "text-[#6E7183] group-hover:text-[#A9ACBA]"} aria-hidden="true" />
      {n.label}
    </Link>
  );
}

function SideQuick() {
  const q = useQuick();
  return (
    <button onClick={q.actions} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent text-[14.5px] font-semibold text-night transition hover:brightness-95 active:scale-[.98]">
      <span className="text-[20px] leading-none" aria-hidden="true">+</span>Hızlı işlem
    </button>
  );
}

export function Shell({ name, role, occ, onShift, clockAction, children }: { name: string; role: string; occ: Occ; onShift: string | null; clockAction: () => Promise<void>; children: React.ReactNode }) {
  return (
    <ToastProvider>
      <QuickProvider>
        <Frame name={name} role={role} occ={occ} onShift={onShift} clockAction={clockAction}>{children}</Frame>
      </QuickProvider>
    </ToastProvider>
  );
}

function Frame({ name, role, occ, onShift, clockAction, children }: { name: string; role: string; occ: Occ; onShift: string | null; clockAction: () => Promise<void>; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [shut, setShut] = useState<Record<string, boolean>>({});
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { try { setShut(JSON.parse(localStorage.getItem("pusula:menu") || "{}")); } catch {} }, []);
  const flip = (t: string) => setShut((s) => { const n = { ...s, [t]: !s[t] }; try { localStorage.setItem("pusula:menu", JSON.stringify(n)); } catch {} return n; });
  const title = titleOf(path);
  const group = path === "/" ? null : GROUPS.find((g) => g.items.some((n) => isActive(path, n.href)))?.title ?? (DAILY.some((n) => n.href !== "/" && isActive(path, n.href)) ? "Günlük" : null);
  const initials = name.split(" ").map((s) => s[0]).slice(0, 2).join("");
  const occTone = occ.pct >= 90 ? "bg-bad" : occ.pct >= 70 ? "bg-[#E0A100]" : "bg-ok";

  const nav = (
    <nav aria-label="Ana menü" className="flex h-full flex-col gap-4 px-3 pb-3 pt-5">
      <div className="flex items-center justify-between px-2">
        <Image src="/logo-beyaz.svg" alt="Pusula" width={112} height={26} priority style={{ height: "auto" }} />
        <button className="flex size-10 items-center justify-center rounded-lg text-[#B9BCC8] hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)} aria-label="Menüyü kapat"><X size={20} /></button>
      </div>
      <SideQuick />
      <div className="-mx-1 flex flex-1 flex-col gap-3 overflow-y-auto px-1 [scrollbar-width:thin]">
        <div className="flex flex-col gap-0.5">{DAILY.map((n) => <Item key={n.href} n={n} path={path} />)}</div>
        {GROUPS.map((g) => {
          const here = g.items.some((n) => isActive(path, n.href));
          const closed = shut[g.title] && !here;
          return (
            <div key={g.title} className="flex flex-col gap-0.5">
              <button onClick={() => flip(g.title)} aria-expanded={!closed} className="flex min-h-8 items-center justify-between rounded-lg px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6E7183] hover:text-[#A9ACBA]">
                {g.title}<ChevronDown size={14} className={`transition-transform ${closed ? "-rotate-90" : ""}`} aria-hidden="true" />
              </button>
              {!closed && g.items.map((n) => <Item key={n.href} n={n} path={path} />)}
            </div>
          );
        })}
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
        <button className="flex size-10 items-center justify-center rounded-lg text-[#8A8D9C] hover:bg-white/10 hover:text-white" aria-label="Çıkış yap" title="Çıkış yap"><LogOut size={17} /></button>
      </form>
    </nav>
  );

  const tabs = [
    { href: "/", label: "Bugün", icon: LayoutDashboard },
    { href: "/kasa", label: "Kasa", icon: ScanLine },
    null,
    { href: "/uyeler", label: "Üyeler", icon: Users },
  ] as const;

  return (
    <div className="min-h-screen pb-[calc(72px+env(safe-area-inset-bottom))] lg:pb-0 lg:pl-64 print:pb-0 print:pl-0">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-night lg:block print:!hidden">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="pop-fade absolute inset-0 bg-night/50 backdrop-blur-[2px]" aria-label="Menüyü kapat" onClick={() => setOpen(false)} />
          <aside className="drawer-in relative h-full w-[300px] max-w-[85vw] bg-night shadow-pop">{nav}</aside>
        </div>
      )}
      <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <span className="flex min-w-0 shrink items-center gap-2 truncate text-[14px] lg:w-56 lg:flex-none">
            {group && <span className="hidden text-subtle sm:inline">{group}</span>}{group && <span className="hidden text-line sm:inline" aria-hidden="true">/</span>}
            <span className="truncate font-semibold">{title}</span>
          </span>
          <div className="hidden flex-1 justify-center md:flex"><SearchButton /></div>
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <MobileSearch />
            <div className="tnum hidden items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-[13px] font-semibold xl:flex" title={`Odak ${occ.odak}/${occ.capOdak} · Meydan ${occ.meydan}/${occ.capMeydan}`}>
              <span className={`size-2 rounded-full ${occTone}`} aria-hidden="true" />%{occ.pct} dolu
            </div>
            <form action={clockAction} className="hidden sm:block"><button title={onShift ? "Mesaiyi bitir" : "Mesaiye başla"} className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold ${onShift ? "border-ok/30 bg-ok-tint text-ok" : "border-line bg-white text-muted hover:text-ink"}`}><span className={`size-2 rounded-full ${onShift ? "bg-ok" : "bg-subtle"}`} aria-hidden="true" /><span className="hidden lg:inline">{onShift ? `Mesaide · ${onShift}` : "Mesaiye başla"}</span></button></form>
            <Link href="/kasa" className="hidden h-10 items-center gap-2 rounded-xl bg-night px-3.5 text-[14px] font-semibold text-white hover:bg-night-2 sm:inline-flex"><QrCode size={16} aria-hidden="true" /><span className="hidden xl:inline">QR okut</span></Link>
          </div>
        </div>
      </header>
      <main className="fade-in mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>

      {/* Telefon ve tablet: alt sekme çubuğu */}
      <nav aria-label="Alt menü" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden print:hidden">
        <div className="mx-auto grid h-[72px] max-w-xl grid-cols-5 items-center">
          {tabs.map((t, i) => t === null ? (
            <div key={i} className="flex justify-center"><QuickButton compact /></div>
          ) : (
            <Link key={t.href} href={t.href} aria-current={isActive(path, t.href) ? "page" : undefined}
              className={`flex h-full flex-col items-center justify-center gap-1 text-[11.5px] font-semibold ${isActive(path, t.href) ? "text-brand" : "text-subtle"}`}>
              <t.icon size={22} aria-hidden="true" />{t.label}
            </Link>
          ))}
          <button onClick={() => setOpen(true)} className="flex h-full flex-col items-center justify-center gap-1 text-[11.5px] font-semibold text-subtle" aria-label="Menüyü aç"><Menu size={22} aria-hidden="true" />Menü</button>
        </div>
      </nav>
    </div>
  );
}

function MobileSearch() {
  const q = useQuick();
  return (
    <button onClick={q.palette} aria-label="Ara" className="flex size-10 items-center justify-center rounded-xl border border-line bg-white text-muted md:hidden">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
    </button>
  );
}
