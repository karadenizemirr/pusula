"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { Check, ChevronLeft, ChevronRight, Coffee, Users } from "lucide-react";
import type { Pkg } from "@/lib/data";
import { tl } from "@/lib/format";
import { Btn, More } from "./ui";
import { HeroMark } from "./compass";

const ease = [0.22, 1, 0.36, 1] as const;

/* ───────── HERO ───────── */
function useCountdown(target: string | null) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { if (!target) return; setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [target]);
  if (!target || now == null) return null;
  const diff = new Date(target).getTime() - now;
  if (diff <= 0) return null;
  return { d: Math.floor(diff / 864e5), h: Math.floor(diff / 36e5) % 24, m: Math.floor(diff / 6e4) % 60 };
}

const SLIDES = [
  { k: "odak", img: "/img/odak.webp", alt: "Odak Salonu: bölmeli bireysel masalar ve masa lambaları", cap: "masalık Odak Salonu · tam sessizlik" },
  { k: "bar", img: "/img/bar.webp", alt: "Kahve barı", cap: "Kahve barı · çay, filtre kahve, latte" },
  { k: "meydan", img: "/img/meydan.webp", alt: "Meydan: yuvarlak masalar", cap: "Meydan · birlikte çalış, soru çöz" },
];
export function Hero({ title, sub, opening, odak, perks = [] }: { title: string; sub: string; opening: string | null; odak: number; perks?: string[] }) {
  const img = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: img, offset: ["start end", "start 0.15"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.88, 1]);
  const radius = useTransform(scrollYProgress, [0, 1], [44, 28]);
  const inner = useTransform(scrollYProgress, [0, 1], [1.15, 1]);
  const cd = useCountdown(opening);
  const [slide, setSlide] = useState(0);
  useEffect(() => { const t = setInterval(() => setSlide((x) => (x + 1) % SLIDES.length), 4500); return () => clearInterval(t); }, []);
  const [lit, setLit] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLit(true), 900); return () => clearTimeout(t); }, []);
  const words = title.trim().split(/\s+/);
  return (
    <section className="relative overflow-hidden bg-white">
      <div aria-hidden="true" className="dots pointer-events-none absolute inset-x-0 top-0 h-[720px]" />
      <div className="relative mx-auto flex max-w-[980px] flex-col items-center gap-5 px-5 pb-14 pt-12 text-center sm:px-8 sm:pt-20">
        <HeroMark />
        <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} className="text-[17px] font-semibold text-subtle sm:text-[19px]">Pusula Kütüphane &amp; Kafe · Ardahan</motion.p>
        <h1 className="display text-[56px] leading-[1.02] sm:text-[88px] lg:text-[104px]">
          {[words.slice(0, 1), words.slice(1)].filter((g) => g.length).map((g, gi) => (
            <span key={gi} className="inline-block whitespace-nowrap">
              <span className={gi === 1 || words.length === 1 ? `hl ${lit ? "in" : ""}` : ""}>
                {g.map((w, k) => (
                  <motion.span key={k} className="inline-block" initial={{ opacity: 0, y: 24, filter: "blur(12px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.9, ease, delay: 0.1 + (gi + k) * 0.09 }}>
                    {w}{k < g.length - 1 && "\u00A0"}
                  </motion.span>
                ))}
              </span>
              {gi === 0 && words.length > 1 && "\u00A0"}
            </span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.45 }} className="max-w-[620px] text-[19px] leading-[1.45] text-muted sm:text-[23px]">{sub}</motion.p>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.6 }} className="flex flex-wrap items-center justify-center gap-x-7 gap-y-4 pt-3">
          <Btn href="#onkayit" big>Ön kayıt ol</Btn>
          <More href="#fiyatlar">Fiyatları gör</More>
        </motion.div>
        {perks.length > 0 && (
          <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85 }} className="flex flex-wrap justify-center gap-x-5 gap-y-2 pt-1 text-[14px] text-muted">
            {perks.map((p) => <li key={p} className="flex items-center gap-1.5"><Check size={15} strokeWidth={2.4} className="text-brand" aria-hidden="true" />{p}</li>)}
          </motion.ul>
        )}
        {cd && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="tnum text-[15px] text-subtle" aria-live="off">
            Açılışa <b className="font-semibold text-ink">{cd.d} gün {cd.h} saat {cd.m} dakika</b>
          </motion.p>
        )}
      </div>
      <div className="mx-auto max-w-[1280px] px-3 pb-6 sm:px-6">
        <motion.div ref={img} style={{ scale, borderRadius: radius }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease, delay: 0.3 }} className="relative aspect-[4/5] overflow-hidden bg-paper sm:aspect-[16/9]">
          <motion.div style={{ scale: inner }} className="absolute inset-0">
            <AnimatePresence initial={false}>
              <motion.div key={slide} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, ease }}>
                <Image src={SLIDES[slide].img} alt={SLIDES[slide].alt} fill priority={slide === 0} sizes="(max-width: 1280px) 100vw, 1280px" className="object-cover" />
              </motion.div>
            </AnimatePresence>
          </motion.div>
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" />
          <div className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-3 sm:inset-x-7 sm:bottom-7">
            <AnimatePresence mode="wait">
              <motion.div key={slide} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.4 }} className="flex items-center gap-3 rounded-full border border-white/20 bg-white/15 py-2 pl-2 pr-4 text-white backdrop-blur-xl">
                <span className="num flex h-8 min-w-8 items-center justify-center rounded-full bg-white px-2 text-[12px] text-ink">{SLIDES[slide].k === "odak" ? odak : SLIDES[slide].k === "bar" ? <Coffee size={15} aria-hidden="true" /> : <Users size={15} aria-hidden="true" />}</span>
                <span className="text-[14px] font-medium">{SLIDES[slide].cap}</span>
              </motion.div>
            </AnimatePresence>
            <div className="hidden gap-1.5 sm:flex" role="tablist" aria-label="Görseller">
              {SLIDES.map((x, i) => <button key={x.k} role="tab" aria-selected={i === slide} aria-label={x.cap} onClick={() => setSlide(i)} className={`h-2 rounded-full transition-all ${i === slide ? "w-6 bg-white" : "w-2 bg-white/50"}`} />)}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ───────── KELİME KELİME AÇILAN METİN ───────── */
function Word({ p, r, children, hi }: { p: MotionValue<number>; r: [number, number]; children: string; hi?: boolean }) {
  const o = useTransform(p, r, [0.14, 1]);
  const [on, setOn] = useState(false);
  useMotionValueEvent(p, "change", (v) => { if (hi) setOn(v >= r[1]); });
  return <><motion.span style={{ opacity: o }} className={hi ? `hl ${on ? "in" : ""}` : ""}>{children}</motion.span>{" "}</>;
}
export function ScrollWords({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  const w = text.split(" ");
  return (
    <p ref={ref} className="display max-w-[900px] text-[34px] leading-[1.15] sm:text-[52px]">
      {w.map((x, i) => <Word key={i} p={scrollYProgress} r={[i / w.length, (i + 1) / w.length]} hi={x.startsWith("*")}>{x.replace(/^\*/, "")}</Word>)}
    </p>
  );
}

/* ───────── SAYAÇ ───────── */
const fmtDur = (n: number) => `${Math.floor(n / 60)} sa ${String(n % 60).padStart(2, "0")} dk`;
export function CountUp({ minutes }: { minutes: number }) {
  const to = minutes;
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [v, setV] = useState(0);
  useEffect(() => { if (!inView) return; const c = animate(0, to, { duration: 1.6, ease, onUpdate: (x) => setV(Math.round(x)) }); return () => c.stop(); }, [inView, to]);
  return <span ref={ref}>{fmtDur(v)}</span>;
}

/* ───────── MİNİ MASA HARİTASI (bento) ───────── */
export function MiniSeats() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const taken = new Set([1, 4, 5, 9, 14, 16, 22, 23, 27]);
  return (
    <div ref={ref} className="grid grid-cols-7 gap-2" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <motion.span key={i} initial={{ opacity: 0, scale: 0.6 }} animate={inView ? { opacity: 1, scale: 1 } : {}} transition={{ delay: i * 0.025, duration: 0.4, ease }}
          className={`aspect-[4/3] rounded-md ${i === 10 ? "bg-accent ring-4 ring-accent/30" : taken.has(i) ? "bg-[#D2D2D7]" : "border-[1.5px] border-brand/50 bg-white"}`} />
      ))}
    </div>
  );
}

/* ───────── ALAN KARUSELİ ───────── */
const SPACES = [
  { e: "Odak Salonu", t: "Konuşma yok. Sadece sen ve hedefin.", img: "/img/odak-2.webp", c: ["Bölmeli masa", "Priz ve lamba", "Kapaklı içecek"] },
  { e: "Meydan", t: "Arkadaşınla soru çöz, fikir tartış.", img: "/img/meydan.webp", c: ["Alçak sesle sohbet", "Yuvarlak ve uzun masalar"] },
  { e: "Kahve barı", t: "Mola burada. Her girişte ikram.", img: "/img/bar.webp", c: ["Çay, filtre kahve, latte", "Üyeye özel fiyat"] },
  { e: "Kırtasiye", t: "Dosyanı gönder, çıkışta al.", img: "/img/giris.webp", c: ["Fotokopi ve baskı", "Spiral cilt, optik form"] },
];
export function SpaceCarousel({ odak, meydan }: { odak: number; meydan: number }) {
  const sc = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState<[boolean, boolean]>([true, false]);
  const upd = () => { const el = sc.current; if (!el) return; setEdge([el.scrollLeft < 8, el.scrollLeft + el.clientWidth > el.scrollWidth - 8]); };
  const go = (d: number) => sc.current?.scrollBy({ left: d * (sc.current.clientWidth * 0.8), behavior: "smooth" });
  const sub = (i: number) => (i === 0 ? `${odak} masa` : i === 1 ? `${meydan} kişilik` : null);
  return (
    <div className="flex flex-col gap-6">
      <div ref={sc} onScroll={upd} className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth scroll-px-5 px-5 pb-2 sm:scroll-px-[max(32px,calc((100vw_-_1120px)/2_+_32px))] sm:px-[max(32px,calc((100vw_-_1120px)/2_+_32px))]">
        {SPACES.map((s, i) => (
          <motion.article key={s.e} initial={{ opacity: 0, x: 40 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease, delay: i * 0.08 }}
            className="group relative h-[500px] w-[300px] shrink-0 snap-start overflow-hidden rounded-[28px] bg-night text-white sm:h-[560px] sm:w-[400px]">
            <Image src={s.img} alt={s.e} fill sizes="400px" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/0 to-black/50" />
            <div className="relative flex h-full flex-col justify-between p-7">
              <div className="flex flex-col gap-2">
                <span className="text-[14px] font-semibold text-white/75">{s.e}{sub(i) ? ` · ${sub(i)}` : ""}</span>
                <h3 className="display text-[26px] leading-[1.12] sm:text-[30px]">{s.t}</h3>
              </div>
              <div className="flex flex-wrap gap-2">{s.c.map((c) => <span key={c} className="rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-medium backdrop-blur-md">{c}</span>)}</div>
            </div>
          </motion.article>
        ))}
        <div aria-hidden="true" className="w-1 shrink-0" />
      </div>
      <div className="mx-auto flex w-full max-w-[1120px] justify-end gap-3 px-5 sm:px-8">
        {[[-1, ChevronLeft, "Önceki", edge[0]], [1, ChevronRight, "Sonraki", edge[1]]].map(([d, I, l, off]) => {
          const Icon = I as typeof ChevronLeft;
          return <button key={l as string} onClick={() => go(d as number)} disabled={off as boolean} aria-label={l as string} className="flex size-9 items-center justify-center rounded-full bg-paper text-ink transition-colors hover:bg-[#E8E8ED] disabled:opacity-35"><Icon size={18} aria-hidden="true" /></button>;
        })}
      </div>
    </div>
  );
}

/* ───────── FİYATLAR ───────── */
/** Fiyat kartından forma paket aktarır */
export const pickPackage = (name: string) => window.dispatchEvent(new CustomEvent("pusula:paket", { detail: name }));
const per = (p: Pkg) => p.kind === "single_entry" ? "Kapanışa kadar" : p.duration_days === 30 ? "30 gün" : p.duration_days === 365 ? "12 ay" : p.duration_days ? `${p.duration_days} gün` : "";
export function PriceSwitch({ packages }: { packages: Pkg[] }) {
  const groups = [
    { k: "uyelik", l: "Üyelik", items: packages.filter((p) => p.kind === "membership") },
    { k: "giris", l: "Giriş", items: packages.filter((p) => p.kind === "single_entry") },
  ].filter((g) => g.items.length);
  const [g, setG] = useState(0);
  if (!groups.length) return null;
  const cur = groups[g];
  return (
    <div className="flex flex-col items-center gap-10">
      {groups.length > 1 && (
        <div role="tablist" aria-label="Paket türü" className="relative flex rounded-full bg-[#E8E8ED] p-1">
          {groups.map((x, i) => (
            <button key={x.k} role="tab" aria-selected={g === i} onClick={() => setG(i)} className={`relative z-10 min-h-9 rounded-full px-6 text-[14px] font-medium transition-colors ${g === i ? "text-ink" : "text-muted"}`}>
              {g === i && <motion.span layoutId="seg" className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,.12)]" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              {x.l}
            </button>
          ))}
        </div>
      )}
      <p className="-mt-4 max-w-[620px] text-center text-[15px] text-muted">{cur.k === "uyelik" ? "Her gün geliyorsan aylık, sınav yılındaysan yıllık en ekonomik seçenek. Aylık pakette ilk ay 4.000 ₺." : "Önce bir gün dene, açılış ayında tek giriş ücretsiz. Haftada 2–3 gün geliyorsan 10'lu kart girişi 180 ₺'ye düşürür."}</p>
      <AnimatePresence mode="wait">
        <motion.div key={cur.k} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.45, ease }}
          className={`grid w-full gap-5 ${cur.items.length >= 3 ? "md:grid-cols-3" : "mx-auto max-w-[760px] md:grid-cols-2"}`}>
          {cur.items.map((p) => (
            <article key={p.code} className={`relative flex flex-col gap-6 rounded-[28px] bg-white p-8 ${p.highlight ? "ring-2 ring-brand" : ""}`}>
              <div className="flex flex-col gap-1.5">
                <span className={`min-h-5 text-[13px] font-semibold ${p.highlight ? "text-brand" : "text-[#B64400]"}`}>{p.badge ? p.badge.toLocaleLowerCase("tr").replace(/^./, (c) => c.toLocaleUpperCase("tr")) : ""}</span>
                <h3 className="text-[24px] font-semibold tracking-[-0.02em]">{p.name}</h3>
                <p className="text-[15px] text-muted">{p.blurb || per(p)}</p>
              </div>
              <div className="display text-[44px] leading-none">{tl(p.price)}</div>
              {p.features.length > 0 && (
                <ul className="flex flex-col gap-3 border-t border-line pt-6">
                  {p.features.map((f) => <li key={f} className="flex items-start gap-2.5 text-[15px] leading-snug"><Check size={17} strokeWidth={2.4} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />{f}</li>)}
                </ul>
              )}
              <div className="mt-auto flex flex-col gap-2 pt-2">
                <a href="#onkayit" onClick={() => pickPackage(p.name)} className={`inline-flex min-h-10 w-full items-center justify-center rounded-full text-[15px] font-medium transition-colors ${p.highlight ? "bg-brand text-white hover:bg-brand-dark" : "border border-brand text-brand hover:bg-brand hover:text-white"}`}>{p.name} için ön kayıt</a>
                {p.max_installments > 1 && <p className="text-center text-[13px] text-subtle">Karta {p.max_installments} taksit</p>}
              </div>
            </article>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
