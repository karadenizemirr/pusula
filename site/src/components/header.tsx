"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight } from "lucide-react";
import type { Site } from "@/lib/data";
import { Logo } from "./logo";

const NAV = [
  { href: "/#alanlar", label: "Salon" },
  { href: "/#fiyatlar", label: "Fiyatlar" },
  { href: "/rezervasyon", label: "Rezervasyon" },
  { href: "/deneme-kulubu", label: "Deneme Kulübü" },
  { href: "/etkinlikler", label: "Etkinlikler" },
];
const MORE = [{ href: "/menu", label: "Menü" }, { href: "/duyurular", label: "Duyurular" }, { href: "/#sss", label: "Sık sorulanlar" }];
const ease = [0.22, 1, 0.36, 1] as const;

export function Header({ site, hasEvents = true }: { site?: Site; hasEvents?: boolean }) {
  const nav = NAV.filter((n) => hasEvents || n.href !== "/etkinlikler");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  useEffect(() => { const f = () => setScrolled(window.scrollY > 8); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  const b = site?.banner;
  const showBanner = b?.active && b.text && (!b.until || new Date(b.until) > new Date());
  return (
    <>
      <header className={`sticky top-0 z-40 transition-[background-color,border-color] duration-300 ${open ? "bg-white" : scrolled ? "border-b border-black/[0.06] bg-white/72 backdrop-blur-xl backdrop-saturate-150" : "border-b border-transparent bg-white"}`}>
        <div className="mx-auto flex h-[52px] max-w-[1120px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link href="/" aria-label="Pusula ana sayfa" className="shrink-0"><Logo className="h-[18px]" /></Link>
          <nav aria-label="Ana menü" className="hidden items-center gap-8 md:flex">
            {nav.map((n) => {
              const active = !n.href.includes("#") && path.startsWith(n.href);
              return <Link key={n.href} href={n.href} className={`text-[13px] transition-colors ${active ? "text-ink" : "text-ink/70 hover:text-ink"}`}>{n.label}</Link>;
            })}
          </nav>
          <div className="flex items-center gap-1">
            <Link href="/#onkayit" className="hidden rounded-full bg-brand px-3.5 py-[5px] text-[13px] font-medium text-white transition-colors hover:bg-brand-dark sm:inline-flex">Ön kayıt</Link>
            <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Menüyü kapat" : "Menüyü aç"} aria-expanded={open} className="-mr-2 flex size-11 items-center justify-center md:hidden">
              <span className="relative block h-3 w-[18px]">
                <motion.span animate={open ? { rotate: 45, y: 5 } : { rotate: 0, y: 0 }} transition={{ duration: 0.3, ease }} className="absolute left-0 top-0 h-[1.5px] w-full rounded bg-ink" />
                <motion.span animate={open ? { rotate: -45, y: -5 } : { rotate: 0, y: 0 }} transition={{ duration: 0.3, ease }} className="absolute bottom-0 left-0 h-[1.5px] w-full rounded bg-ink" />
              </span>
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0 }} animate={{ height: "calc(100dvh - 52px)" }} exit={{ height: 0 }} transition={{ duration: 0.45, ease }} className="overflow-hidden bg-white md:hidden" role="dialog" aria-modal="true" aria-label="Menü">
              <nav className="flex flex-col px-8 pb-10 pt-4">
                {nav.map((n, i) => (
                  <motion.div key={n.href} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.035, duration: 0.35 }}>
                    <Link href={n.href} onClick={() => setOpen(false)} className="block py-2 text-[28px] font-semibold tracking-[-0.03em]">{n.label}</Link>
                  </motion.div>
                ))}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-6 flex flex-col gap-1 border-t border-line pt-6">
                  {MORE.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-1.5 text-[15px] text-muted">{n.label}</Link>)}
                  <Link href="/#onkayit" onClick={() => setOpen(false)} className="mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-brand text-[17px] font-medium text-white">Ön kayıt ol</Link>
                </motion.div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      {showBanner && !open && (
        <div className="bg-paper px-5 py-3 text-center text-[14px] text-ink">
          {b!.label && <span className="mr-1.5 font-semibold">{b!.label.toLocaleLowerCase("tr").replace(/^./, (c) => c.toLocaleUpperCase("tr"))}.</span>}
          <span>{b!.text}</span>
          {b!.link && <Link href={b!.link} className="ml-1.5 inline-flex items-center text-brand hover:underline">{b!.link_text || "İncele"}<ChevronRight size={14} aria-hidden="true" /></Link>}
        </div>
      )}
    </>
  );
}
