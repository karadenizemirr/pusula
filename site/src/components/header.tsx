"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Site } from "@/lib/data";

const NAV = [
  { href: "/#alanlar", label: "Salon" },
  { href: "/#fiyatlar", label: "Fiyatlar" },
  { href: "/rezervasyon", label: "Rezervasyon" },
  { href: "/deneme-takvimi", label: "Denemeler" },
  { href: "/etkinlikler", label: "Etkinlikler" },
  { href: "/blog", label: "Blog" },
];
const MORE = [{ href: "/odalar", label: "Kapsül odalar" }, { href: "/deneme-kulubu", label: "Deneme Kulübü" }, { href: "/dijital-paketler", label: "Dijital paketler" }, { href: "/menu", label: "Menü" }, { href: "/etkinlikler#duyurular", label: "Duyurular" }, { href: "/#sss", label: "Sık sorulanlar" }];
const ease = [0.22, 1, 0.36, 1] as const;
const cap = (t: string) => t.toLocaleLowerCase("tr").replace(/^./, (c) => c.toLocaleUpperCase("tr"));
const Arrow = ({ s = 8 }: { s?: number }) => <svg viewBox="0 0 77.88 75" width={s} height={s * 0.96} aria-hidden="true"><polygon points="38.94,0 77.88,75 51.92,75 38.94,46.15 25.96,75 0,75" fill="#FFD23F" /></svg>;

/** Beyaz buzlu cam üst çubuk; kaydırınca ince bir çizgi belirir. */
export function Header({ site }: { site?: Site }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  const b = site?.banner;
  const showBanner = b?.active && b.text && (!b.until || new Date(b.until) > new Date());
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { const f = () => setScrolled(window.scrollY > 8); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  const isOn = (href: string) => !href.includes("#") && path.startsWith(href);
  return (
    <>
      <header className={`sticky top-0 z-40 text-ink transition-[background-color,box-shadow] duration-300 ${open ? "bg-white" : scrolled ? "bg-white/80 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl backdrop-saturate-150" : path === "/" ? "bg-transparent" : "bg-white/80 backdrop-blur-xl backdrop-saturate-150"}`}>
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-6 px-5 sm:h-[76px] sm:px-6">
          <Link href="/" aria-label="Pusula ana sayfa" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Pusula" width={124} height={22} className="h-[19px] w-auto sm:h-[22px]" />
          </Link>
          <nav aria-label="Ana menü" className="hidden items-center gap-1 rounded-full border border-line/70 bg-white/60 p-1 backdrop-blur md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={isOn(n.href) ? "page" : undefined} className={`rounded-full px-3.5 py-2 text-[14.5px] transition-colors lg:px-4 ${isOn(n.href) ? "bg-ink font-medium text-white" : "text-muted hover:bg-paper hover:text-ink"}`}>{n.label}</Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/#onkayit" className="hidden rounded-full bg-brand px-5 py-2.5 text-[14.5px] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(47,91,255,0.6)] transition-colors hover:bg-brand-dark sm:inline-flex">Ön kayıt</Link>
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
            <motion.div initial={{ height: 0 }} animate={{ height: "calc(100dvh - 64px)" }} exit={{ height: 0 }} transition={{ duration: 0.45, ease }} className="overflow-hidden bg-white md:hidden" role="dialog" aria-modal="true" aria-label="Menü">
              <nav className="flex flex-col px-8 pb-10 pt-4">
                {NAV.map((n, i) => (
                  <motion.div key={n.href} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.035, duration: 0.35 }}>
                    <Link href={n.href} onClick={() => setOpen(false)} className={`flex items-center gap-3 py-2 text-[28px] font-semibold tracking-[-0.03em] ${isOn(n.href) ? "text-ink" : "text-ink/80"}`}>{n.label}{isOn(n.href) && <Arrow s={12} />}</Link>
                  </motion.div>
                ))}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-6 flex flex-col gap-1 border-t border-line pt-6">
                  {MORE.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-1.5 text-[15px] text-muted">{n.label}</Link>)}
                  <Link href="/#onkayit" onClick={() => setOpen(false)} className="mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-brand text-[17px] font-semibold text-white">Ön kayıt ol</Link>
                </motion.div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      {showBanner && !open && path !== "/" && (
        <div className="bg-paper px-5 py-3 text-center text-[14px] text-ink">
          {b!.label && <span className="mr-1 font-semibold">{cap(b!.label)}.</span>}
          <span className="text-muted">{b!.text}</span>
          {b!.link && <Link href={b!.link} className="ml-1.5 whitespace-nowrap text-brand hover:underline">{b!.link_text || "İncele"} ›</Link>}
        </div>
      )}
    </>
  );
}
