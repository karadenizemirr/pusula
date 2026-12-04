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
  { href: "/deneme-kulubu", label: "Deneme Kulübü" },
  { href: "/etkinlikler", label: "Etkinlikler" },
  { href: "/blog", label: "Blog" },
];
const MORE = [{ href: "/menu", label: "Menü" }, { href: "/etkinlikler#duyurular", label: "Duyurular" }, { href: "/#sss", label: "Sık sorulanlar" }];
const ease = [0.22, 1, 0.36, 1] as const;
const cap = (t: string) => t.toLocaleLowerCase("tr").replace(/^./, (c) => c.toLocaleUpperCase("tr"));
const Arrow = ({ s = 8 }: { s?: number }) => <svg viewBox="0 0 77.88 75" width={s} height={s * 0.96} aria-hidden="true"><polygon points="38.94,0 77.88,75 51.92,75 38.94,46.15 25.96,75 0,75" fill="#FFD23F" /></svg>;

/** Gece: koyu, tabela gibi bir üst çubuk; üstünde sarı duyuru şeridi. */
export function Header({ site }: { site?: Site }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  const b = site?.banner;
  const showBanner = b?.active && b.text && (!b.until || new Date(b.until) > new Date());
  const isOn = (href: string) => !href.includes("#") && path.startsWith(href);
  return (
    <>
      {showBanner && (
        <div className="bg-accent px-5 py-2.5 text-center text-[13.5px] leading-snug text-ink">
          {b!.label && <b className="font-semibold">{cap(b!.label)}. </b>}
          <span>{b!.text}</span>
          {b!.link && <Link href={b!.link} className="ml-1.5 whitespace-nowrap font-semibold underline underline-offset-2">{b!.link_text || "İncele"}</Link>}
        </div>
      )}
      <header className="sticky top-0 z-40 bg-night text-white">
        <div className="mx-auto flex h-[68px] max-w-[1120px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link href="/" aria-label="Pusula ana sayfa" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-beyaz.svg" alt="Pusula" width={112} height={20} className="h-[20px] w-auto" />
          </Link>
          <nav aria-label="Ana menü" className="hidden items-center gap-8 md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={isOn(n.href) ? "page" : undefined} className={`relative py-2 text-[14.5px] transition-colors ${isOn(n.href) ? "text-white" : "text-white/65 hover:text-white"}`}>
                {n.label}
                {isOn(n.href) && <span className="absolute -bottom-1 left-1/2 -translate-x-1/2"><Arrow /></span>}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/#onkayit" className="hidden h-10 items-center rounded-full bg-accent px-5 text-[14px] font-semibold text-ink transition-transform hover:scale-[1.03] sm:inline-flex">Ön kayıt ol</Link>
            <button onClick={() => setOpen((o) => !o)} aria-label={open ? "Menüyü kapat" : "Menüyü aç"} aria-expanded={open} className="-mr-2 flex size-11 items-center justify-center md:hidden">
              <span className="relative block h-3 w-[18px]">
                <motion.span animate={open ? { rotate: 45, y: 5 } : { rotate: 0, y: 0 }} transition={{ duration: 0.3, ease }} className="absolute left-0 top-0 h-[1.5px] w-full rounded bg-white" />
                <motion.span animate={open ? { rotate: -45, y: -5 } : { rotate: 0, y: 0 }} transition={{ duration: 0.3, ease }} className="absolute bottom-0 left-0 h-[1.5px] w-full rounded bg-white" />
              </span>
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0 }} animate={{ height: "calc(100dvh - 68px)" }} exit={{ height: 0 }} transition={{ duration: 0.45, ease }} className="overflow-hidden bg-night md:hidden" role="dialog" aria-modal="true" aria-label="Menü">
              <nav className="flex flex-col px-8 pb-10 pt-4">
                {NAV.map((n, i) => (
                  <motion.div key={n.href} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.035, duration: 0.35 }}>
                    <Link href={n.href} onClick={() => setOpen(false)} className={`flex items-center gap-3 py-2 text-[28px] font-semibold tracking-[-0.03em] ${isOn(n.href) ? "text-white" : "text-white/80"}`}>{n.label}{isOn(n.href) && <Arrow s={12} />}</Link>
                  </motion.div>
                ))}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-6 flex flex-col gap-1 border-t border-white/15 pt-6">
                  {MORE.map((n) => <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-1.5 text-[15px] text-white/60">{n.label}</Link>)}
                  <Link href="/#onkayit" onClick={() => setOpen(false)} className="mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-accent text-[17px] font-semibold text-ink">Ön kayıt ol</Link>
                </motion.div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
