"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { MessageCircle, VolumeX } from "lucide-react";
import { waLink } from "@/lib/format";
import { Btn } from "./ui";

const EXAMS = ["YKS", "LGS", "KPSS", "ALES", "final"];
const ease = [0.22, 1, 0.36, 1] as const;

function useCountdown(target: string | null) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { if (!target) return; setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [target]);
  if (!target || now == null) return null;
  const diff = new Date(target).getTime() - now;
  if (diff <= 0) return null;
  return { d: Math.floor(diff / 864e5), h: Math.floor(diff / 36e5) % 24, m: Math.floor(diff / 6e4) % 60, s: Math.floor(diff / 1e3) % 60 };
}

export function Hero({ title, sub, whatsapp, opening, odak }: { title: string; sub: string; whatsapp: string; opening: string | null; odak: number }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % EXAMS.length), 2200); return () => clearInterval(t); }, []);
  const cd = useCountdown(opening);
  const all = title.trim().split(/\s+/);
  const words = all.length > 1 ? [all[0]] : all;
  const last = all.length > 1 ? all.slice(1).join(" ") : null;

  return (
    <section ref={ref} className="relative overflow-hidden bg-white">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[560px] rounded-full bg-brand-tint blur-3xl" />
      <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pb-28 lg:pt-16">
        <div className="flex flex-col gap-7">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex min-h-8 items-center gap-2 rounded-full bg-brand-tint px-3 text-[13.5px] font-semibold text-brand"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-brand" /></span>Ardahan</span>
            <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-paper px-3 text-[13.5px] font-semibold">
              <span className="relative inline-flex h-5 w-[52px] overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={EXAMS[i]} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} transition={{ duration: 0.4, ease }} className="absolute inset-0 text-brand">{EXAMS[i]}</motion.span>
                </AnimatePresence>
              </span>
              <span>hazırlığına</span>
            </span>
          </motion.div>
          <h1 className="display text-[52px] leading-[1.02] sm:text-[72px] lg:text-[80px]">
            {words.map((w, k) => (
              <motion.span key={k} className="mr-[.22em] inline-block" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.1 + k * 0.08 }}>{w}</motion.span>
            ))}
            {last && <><br /><span className="relative inline-block">
              <motion.span aria-hidden="true" className="absolute inset-x-[-.08em] bottom-[.08em] top-[.14em] -z-0 origin-left bg-accent" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.7, ease, delay: 0.55 }} />
              <motion.span className="relative inline-block" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.35 }}>{last}</motion.span>
            </span></>}
          </h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.5 }} className="max-w-[520px] text-[18px] leading-relaxed text-muted sm:text-[20px]">{sub}</motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.62 }} className="flex flex-wrap gap-3">
            <Btn href="#onkayit" big arrow>Ön kayıt ol</Btn>
            <Btn href={waLink(whatsapp, "Merhaba, Pusula hakkında bilgi almak istiyorum.")} external kind="ghost" big icon={<MessageCircle size={19} aria-hidden="true" />}>WhatsApp&apos;tan yaz</Btn>
          </motion.div>
          <motion.dl initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.8 }} className="flex flex-wrap gap-x-8 gap-y-4 pt-2">
            {[[String(odak), "masalık sessiz salon"], ["00.00", "'a kadar açık"], ["QR", "ile giriş-çıkış takibi"]].map(([a, b]) => (
              <div key={b} className="flex flex-col gap-0.5 border-l-2 border-line pl-4"><dt className="display order-1 text-[26px]">{a}</dt><dd className="order-2 text-[14px] text-muted">{b}</dd></div>
            ))}
          </motion.dl>
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.94, rotate: 1.5 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 1, ease, delay: 0.2 }} className="relative">
          <div className="relative aspect-[4/4.4] overflow-hidden rounded-[28px] sm:aspect-[4/3.6] lg:aspect-[4/4.6]">
            <motion.div style={{ y, scale }} className="absolute inset-[-6%_0]">
              <Image src="/img/odak.webp" alt="Odak Salonu: bölmeli bireysel masalar ve masa lambaları" fill priority sizes="(max-width: 1024px) 100vw, 560px" className="object-cover" />
            </motion.div>
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night/40 via-transparent to-transparent" />
          </div>
          <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, ease, delay: 0.9 }} className="absolute -left-3 bottom-6 flex items-center gap-3.5 rounded-2xl bg-white p-4 pr-5 shadow-[0_20px_50px_-16px_rgba(13,15,26,.35)] sm:-left-8">
            <span className="flex size-11 items-center justify-center rounded-xl bg-brand text-white"><VolumeX size={22} aria-hidden="true" /></span>
            <span className="flex flex-col"><strong className="text-[15px]">Odak Salonu</strong><span className="text-[13.5px] text-muted">{odak} masa · tam sessizlik</span></span>
          </motion.div>
          {cd ? (
            <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 1 }} className="absolute -right-2 -top-5 rounded-2xl bg-night px-5 py-4 text-white shadow-[0_20px_50px_-16px_rgba(13,15,26,.5)] sm:-right-6" aria-live="off">
              <div className="text-[12.5px] font-semibold tracking-[.12em] text-white/70">AÇILIŞA</div>
              <div className="display flex gap-3 text-[26px] text-accent">
                {[[cd.d, "gün"], [cd.h, "sa"], [cd.m, "dk"], [cd.s, "sn"]].map(([v, l]) => <span key={l as string} className="flex flex-col items-center leading-none">{String(v).padStart(2, "0")}<span className="mt-1 font-sans text-[11px] font-semibold text-white/60">{l}</span></span>)}
              </div>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 1 }} className="absolute -right-2 -top-5 rounded-2xl bg-accent px-5 py-3.5 text-night shadow-[0_20px_50px_-16px_rgba(13,15,26,.4)] sm:-right-6">
              <div className="display text-[18px]">Çok yakında</div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
