"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { Pkg } from "@/lib/data";
import { tl } from "@/lib/format";
import { Btn, More } from "./ui";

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
  { k: "giris", img: "/img/giris.webp", alt: "Pusula girişi: kahve barı, sarı sarkıt lambalar ve Pusula tabelası", cap: "Giriş ve kahve barı" },
  { k: "odak", img: "/img/odak.webp", alt: "Odak Salonu: bölmeli bireysel masalar ve masa lambaları", cap: "Odak Salonu" },
  { k: "meydan", img: "/img/meydan.webp", alt: "Meydan: yuvarlak masalar ve bar tabureleri", cap: "Meydan" },
  { k: "bar", img: "/img/bar.webp", alt: "Kahve barı: filtre kahve, çay ve vitrin", cap: "Kahve barı" },
];
const DUR = 6000;
export type Fact = { v: string; l: string };
export type HeroBanner = { label: string; text: string; link: string; link_text: string } | null;
type HeroP = { title: string; sub: string; opening: string | null; facts: Fact[]; banner: HeroBanner };
const splitTitle = (t: string) => { const w = t.trim().split(/\s+/); return [w[0], w.slice(1).join(" ")]; };
function useSlides() {
  const [i, setI] = useState(0); const [paused, setPaused] = useState(false);
  useEffect(() => { if (paused) return; const t = setTimeout(() => setI((x) => (x + 1) % SLIDES.length), DUR); return () => clearTimeout(t); }, [i, paused]);
  return { i, setI, paused, setPaused };
}
const cap1 = (x: string) => x.charAt(0).toLocaleUpperCase("tr") + x.slice(1).toLocaleLowerCase("tr");

/* Hero — Apple ürün sayfası gibi: üstte kısa söz, altta geniş ve yaşayan bir salon görseli, en altta bir bakışta dört bilgi */
export function Hero({ title, sub, opening, facts, banner }: HeroP) {
  const { i, setI, paused, setPaused } = useSlides(); const [a, b] = splitTitle(title);
  const cd = useCountdown(opening);
  const img = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: img, offset: ["start end", "start 0.15"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);
  const radius = useTransform(scrollYProgress, [0, 1], [32, 20]);
  const short = sub.split(/(?<=\.)\s/)[0];
  const up = (d: number, y = 16) => ({ initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, ease, delay: d } });
  return (
    <section className="overflow-hidden bg-white">
      <div className="mx-auto flex max-w-[980px] flex-col items-center gap-5 px-5 pb-10 pt-10 text-center sm:px-8 sm:pb-14 sm:pt-16">
        {banner ? (
          <motion.a {...up(0, 8)} href={banner.link || "#onkayit"} className="group inline-flex max-w-full items-center gap-2.5 rounded-full border border-line bg-white py-1.5 pl-2 pr-3.5 text-[13px] shadow-[0_1px_2px_rgba(23,24,28,0.05)] transition-colors hover:border-[#CFCAC0] sm:text-[14px]">
            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-2.5 py-0.5 text-[12px] font-semibold text-white"><span className="relative flex size-1.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" /><span className="relative inline-flex size-1.5 rounded-full bg-accent" /></span>{cap1(banner.label || "Yeni")}</span>
            <span className="hidden truncate text-muted sm:inline">{banner.text}</span>
            <span className="whitespace-nowrap text-brand sm:hidden">{banner.link_text || "İncele"} ›</span>
            <span className="hidden shrink-0 text-brand transition-transform group-hover:translate-x-0.5 sm:inline">›</span>
          </motion.a>
        ) : (
          <motion.p {...up(0, 8)} className="text-[15px] font-semibold text-subtle sm:text-[17px]">Ardahan · Kütüphane &amp; Kafe</motion.p>
        )}
        <motion.h1 {...up(0.08, 24)} className="display text-[50px] leading-[1.0] sm:text-[92px] lg:text-[104px]">
          {a} <span className={`whitespace-nowrap hl ${b ? "in" : ""}`}>{b}</span>
        </motion.h1>
        <motion.p {...up(0.18, 12)} className="max-w-[640px] text-[19px] leading-[1.45] text-muted sm:text-[23px]">
          <span className="font-semibold text-ink">Ardahan&apos;ın kütüphane kafesi.</span> {short}
        </motion.p>
        <motion.div {...up(0.3, 8)} className="flex flex-wrap items-center justify-center gap-x-7 gap-y-3 pt-2">
          <Btn href="#onkayit" big>Ön kayıt ol</Btn>
          <More href="#fiyatlar">Fiyatları gör</More>
        </motion.div>
        {cd && <p className="tnum text-[14px] text-subtle">Açılışa {cd.d} gün {cd.h} saat {cd.m} dakika</p>}
      </div>

      <div className="mx-auto max-w-[1320px] px-3 sm:px-6">
        <motion.div ref={img} style={{ scale, borderRadius: radius }}
          initial={{ opacity: 0, y: 40, clipPath: "inset(6% 4% 0% 4% round 32px)" }} animate={{ opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0% round 32px)" }} transition={{ duration: 1.3, ease, delay: 0.3 }}
          onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
          className="relative aspect-[4/5] overflow-hidden bg-paper sm:aspect-[16/9] lg:aspect-[2/1]">
          <AnimatePresence initial={false}>
            <motion.div key={i} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.4, ease }}>
              <motion.div className="absolute inset-0" initial={{ scale: 1.1 }} animate={{ scale: 1 }} transition={{ duration: DUR / 1000 + 1.4, ease: "linear" }}>
                <Image src={SLIDES[i].img} alt={SLIDES[i].alt} fill priority={i === 0} sizes="(max-width: 1320px) 100vw, 1320px" className="object-cover" />
              </motion.div>
            </motion.div>
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-black/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-5 text-white sm:flex-row sm:items-end sm:justify-between sm:p-8">
            <AnimatePresence mode="wait">
              <motion.p key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.5, ease }} className="text-[15px] font-semibold sm:text-[17px]">
                {SLIDES[i].cap}<span className="ml-2 font-normal text-white/65">· görselleştirme</span>
              </motion.p>
            </AnimatePresence>
            <div className="flex items-center gap-2 self-start rounded-full bg-white/15 p-2 backdrop-blur-md sm:self-auto" role="tablist" aria-label="Salon görselleri">
              {SLIDES.map((x, k) => (
                <button key={x.k} role="tab" aria-selected={k === i} aria-label={x.cap} onClick={() => setI(k)} className={`relative h-1.5 overflow-hidden rounded-full bg-white/35 transition-[width] duration-500 ${k === i ? "w-9" : "w-1.5 hover:bg-white/60"}`}>
                  {k === i && <motion.span key={`${i}-${paused}`} className="absolute inset-y-0 left-0 rounded-full bg-white" initial={{ width: paused ? "100%" : "0%" }} animate={{ width: "100%" }} transition={{ duration: paused ? 0 : DUR / 1000, ease: "linear" }} />}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {facts.length > 0 && (
        <div className="mx-auto max-w-[1120px] px-5 pb-6 pt-10 sm:px-8 sm:pt-14">
          <dl className="grid grid-cols-2 gap-y-8 sm:grid-cols-4 sm:divide-x sm:divide-line">
            {facts.map((f, k) => (
              <motion.div key={f.l} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.7 + k * 0.08 }} className="flex flex-col items-center gap-1.5 px-3 text-center">
                <dd className="num text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink sm:text-[32px]">{f.v}</dd>
                <dt className="text-[13.5px] text-muted sm:text-[14.5px]">{f.l}</dt>
              </motion.div>
            ))}
          </dl>
        </div>
      )}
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
      <p className="-mt-4 max-w-[620px] text-center text-[15px] text-muted">{cur.k === "uyelik" ? "Her gün geliyorsan aylık, sınav yılındaysan yıllık en ekonomik seçenek. Sabahları çalışanlara sabah üyeliği." : "Önce bir gün dene. Haftada 2–3 gün geliyorsan 10'lu kart girişi 180 ₺'ye düşürür."}</p>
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
