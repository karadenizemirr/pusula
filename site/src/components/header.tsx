"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, MessageCircle, X } from "lucide-react";
import type { Site } from "@/lib/data";
import { waLink } from "@/lib/format";
import { Logo } from "./logo";
import { Btn } from "./ui";

const NAV = [
  { href: "/#alanlar", label: "Alanlar" },
  { href: "/#fiyatlar", label: "Fiyatlar" },
  { href: "/rezervasyon", label: "Rezervasyon" },
  { href: "/deneme-kulubu", label: "Deneme Kulübü" },
  { href: "/etkinlikler", label: "Etkinlikler" },
  { href: "/menu", label: "Menü" },
  { href: "/#sss", label: "SSS" },
];

export function Header({ site }: { site?: Site }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 12);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  const b = site?.banner;
  const showBanner = b?.active && b.text && (!b.until || new Date(b.until) > new Date());
  return (
    <>
      {showBanner && (
        <div className="bg-night px-5 py-2.5 text-center text-[13.5px] text-white sm:text-[14px]">
          {b!.label && <span className="display mr-2.5 inline-block rounded bg-accent px-2 py-0.5 align-middle text-[11px] text-night">{b!.label}</span>}
          <span className="align-middle">{b!.text}</span>
          {b!.link && <Link href={b!.link} className="ml-2 align-middle font-semibold text-accent underline-offset-4 hover:underline">{b!.link_text || "İncele"} →</Link>}
        </div>
      )}
      <header className={`sticky top-0 z-40 transition-all duration-300 ${scrolled ? "border-b border-line/80 bg-white/80 backdrop-blur-xl" : "border-b border-transparent bg-white"}`}>
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link href="/" aria-label="Pusula ana sayfa" className="shrink-0"><Logo className="h-[22px] sm:h-6" /></Link>
          <nav aria-label="Ana menü" className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => {
              const active = !n.href.includes("#") && path.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} className={`relative rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors hover:bg-paper ${active ? "text-brand" : "text-ink"}`}>
                  {n.label}
                  {active && <motion.span layoutId="nav-dot" className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full bg-brand" />}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            {site?.whatsapp && <span className="hidden md:block"><Btn href={waLink(site.whatsapp)} external kind="ghost" icon={<MessageCircle size={18} aria-hidden="true" />}>WhatsApp</Btn></span>}
            <span className="hidden sm:block"><Btn href="/#onkayit">Ön kayıt ol</Btn></span>
            <button onClick={() => setOpen(true)} aria-label="Menüyü aç" aria-expanded={open} className="flex size-12 items-center justify-center rounded-full border-[1.5px] border-line lg:hidden"><Menu size={22} /></button>
          </div>
        </div>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 flex flex-col bg-night text-white lg:hidden" initial={{ clipPath: "circle(0% at 92% 4%)" }} animate={{ clipPath: "circle(150% at 92% 4%)" }} exit={{ clipPath: "circle(0% at 92% 4%)" }} transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }} role="dialog" aria-modal="true" aria-label="Menü">
            <div className="flex h-[72px] items-center justify-between px-5">
              <Logo light className="h-[22px]" />
              <button onClick={() => setOpen(false)} aria-label="Menüyü kapat" className="flex size-12 items-center justify-center rounded-full border-[1.5px] border-white/25"><X size={22} /></button>
            </div>
            <nav aria-label="Mobil menü" className="flex flex-1 flex-col gap-1 px-5 pt-6">
              {NAV.map((n, i) => (
                <motion.div key={n.href} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.05 }}>
                  <Link href={n.href} onClick={() => setOpen(false)} className="display block py-3 text-[30px]">{n.label}</Link>
                </motion.div>
              ))}
            </nav>
            <div className="flex flex-col gap-3 p-5 pb-8">
              <Btn href="/#onkayit" kind="yellow" big onClick={() => setOpen(false)}>Ön kayıt ol</Btn>
              {site?.whatsapp && <Btn href={waLink(site.whatsapp)} external kind="light" big icon={<MessageCircle size={18} aria-hidden="true" />}>WhatsApp&apos;tan yaz</Btn>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
