"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react";
import { Check, ChevronLeft, ChevronRight, Coffee } from "lucide-react";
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

export type Fact = { v: string; l: string };
export type HeroBanner = { label: string; text: string; link: string; link_text: string } | null;
type HeroP = { title: string; sub: string; opening: string | null; facts: Fact[]; banner: HeroBanner };
const splitTitle = (t: string) => { const w = t.trim().split(/\s+/); return [w[0], w.slice(1).join(" ")]; };
const cap1 = (x: string) => x.charAt(0).toLocaleUpperCase("tr") + x.slice(1).toLocaleLowerCase("tr");

/* Hero — beyaz buzlu header altında sıcak zemin, ortalı söz; altında salon kolajı ve üstünde uygulamadan küçük kartlar */
function Float({ children, className = "", d = 0, y = 6 }: { children: React.ReactNode; className?: string; d?: number; y?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, ease, delay: d }} className={`absolute z-10 ${className}`}>
      <motion.div animate={{ y: [0, -y, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: d }}>{children}</motion.div>
    </motion.div>
  );
}
function Tile({ src, alt, className = "", priority, zoom, pos }: { src: string; alt: string; className?: string; priority?: boolean; zoom?: boolean; pos?: string }) {
  return (
    <div className={`overflow-hidden rounded-[22px] bg-paper sm:rounded-[28px] ${className}`}>
      <motion.div className="absolute inset-0" initial={{ scale: zoom ? 1.12 : 1.04 }} animate={{ scale: 1 }} transition={{ duration: zoom ? 9 : 2, ease: "easeOut" }}>
        <Image src={src} alt={alt} fill priority={priority} sizes="(max-width: 640px) 100vw, 760px" quality={90} className="object-cover" style={pos ? { objectPosition: pos } : undefined} />
      </motion.div>
    </div>
  );
}
export function Hero({ title, sub, opening, facts, banner }: HeroP) {
  const [a, b] = splitTitle(title);
  const cd = useCountdown(opening);
  const stage = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start end", "start 0.2"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.96, 1]);
  const short = sub.split(/(?<=\.)\s/)[0];
  const up = (d: number, y = 16) => ({ initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, ease, delay: d } });
  return (
    <section className="relative -mt-16 overflow-hidden pt-16 sm:-mt-[76px] sm:pt-[76px] bg-[linear-gradient(180deg,#FFFFFF_0%,#FBFAF7_35%,#F7F5F0_70%,#FFFFFF_100%)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-40 size-[560px] rounded-full bg-accent/25 blur-[130px]" />
        <div className="absolute -right-48 top-24 size-[600px] rounded-full bg-brand/[0.10] blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#17181C14_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(180deg,#000_0%,transparent_55%)]" />
      </div>

      <div className="relative mx-auto flex max-w-[980px] flex-col items-center gap-5 px-5 pb-12 pt-12 text-center sm:px-8 sm:pb-16 sm:pt-20">
        {banner ? (
          <motion.a {...up(0, 8)} href={banner.link || "#onkayit"} className="group inline-flex max-w-full items-center gap-2.5 rounded-full border border-line bg-white/80 py-1.5 pl-2 pr-3.5 text-[13px] shadow-[0_1px_2px_rgba(23,24,28,0.05)] backdrop-blur transition-colors hover:border-[#CFCAC0] sm:text-[14px]">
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

      <motion.div ref={stage} style={{ scale }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease, delay: 0.3 }} className="relative mx-auto max-w-[1240px] px-3 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:h-[600px] lg:grid-cols-[1.75fr_1fr] lg:grid-rows-2">
          <div className="relative col-span-2 aspect-[4/3.4] sm:aspect-[16/9] lg:col-span-1 lg:row-span-2 lg:aspect-auto">
            <Tile src="/img/giris.webp" alt="Pusula girişi: kahve barı, sarı sarkıt lambalar ve Pusula tabelası" className="absolute inset-0" priority zoom pos="68% 50%" />
            <Float d={0.9} className="left-3 top-3 sm:left-6 sm:top-6">
              <div className="flex items-center gap-3 rounded-2xl bg-white/95 py-2.5 pl-2.5 pr-4 text-left shadow-[0_12px_32px_-8px_rgba(23,24,28,0.28)] backdrop-blur">
                <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-[13px] font-bold text-ink">O7</span>
                <span className="flex flex-col leading-tight"><span className="text-[13.5px] font-semibold text-ink">Masan hazır</span><span className="text-[12px] text-muted">Odak Salonu · O-07</span></span>
              </div>
            </Float>
            <Float d={1.15} y={8} className="bottom-3 right-3 sm:bottom-6 sm:right-6">
              <div className="w-[164px] rounded-2xl bg-white/95 p-3 text-left sm:w-[230px] sm:p-4 shadow-[0_16px_40px_-10px_rgba(23,24,28,0.32)] backdrop-blur">
                <p className="text-[10.5px] sm:text-[11.5px] font-medium uppercase tracking-[0.06em] text-subtle">Bugün çalıştın</p>
                <p className="num pt-1 text-[20px] leading-none text-ink sm:text-[28px]">4 sa 12 dk</p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper"><motion.div initial={{ width: 0 }} animate={{ width: "72%" }} transition={{ duration: 1.6, ease, delay: 1.5 }} className="h-full rounded-full bg-brand" /></div>
                <p className="pt-2 text-[11px] text-muted sm:text-[12px]">Haftalık hedefin %72&apos;si</p>
              </div>
            </Float>
          </div>
          <div className="relative aspect-square sm:aspect-[4/3] lg:aspect-auto">
            <Tile src="/img/odak.webp" alt="Odak Salonu: bölmeli bireysel masalar ve masa lambaları" className="absolute inset-0" />
            <span className="absolute bottom-3 left-3 rounded-full bg-black/45 px-3 py-1.5 text-[12px] font-medium text-white backdrop-blur-md sm:bottom-4 sm:left-4 sm:text-[13px]">Odak Salonu<span className="hidden sm:inline"> · tam sessizlik</span></span>
          </div>
          <div className="relative aspect-square sm:aspect-[4/3] lg:aspect-auto">
            <Tile src="/img/bar.webp" alt="Kahve barı: filtre kahve, çay ve vitrin" className="absolute inset-0" />
            <Float d={1.35} y={5} className="bottom-3 left-3 sm:bottom-4 sm:left-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/95 py-1.5 pl-1.5 pr-3 text-[12px] font-semibold text-ink shadow-[0_8px_24px_-8px_rgba(23,24,28,0.3)] sm:text-[13px]"><span className="flex size-6 items-center justify-center rounded-full bg-ink text-accent"><Coffee size={13} strokeWidth={2.4} aria-hidden="true" /></span>Girişte ikram</span>
            </Float>
          </div>
        </div>
        <p className="pt-3 text-right text-[12px] text-subtle">Görseller açılış öncesi iç mekân canlandırmasıdır.</p>
      </motion.div>

      {facts.length > 0 && (
        <div className="relative mx-auto max-w-[1120px] px-5 pb-16 pt-10 sm:px-8 sm:pt-12">
          <dl className="grid grid-cols-2 gap-y-8 rounded-[28px] border border-line bg-white/70 py-8 backdrop-blur sm:grid-cols-4 sm:divide-x sm:divide-line">
            {facts.map((f, k) => (
              <motion.div key={f.l} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.7 + k * 0.08 }} className="flex flex-col items-center gap-1.5 px-3 text-center">
                <dd className="num text-[24px] font-semibold leading-none tracking-[-0.02em] text-ink sm:text-[30px]">{f.v}</dd>
                <dt className="text-[13px] text-muted sm:text-[14px]">{f.l}</dt>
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
  { e: "Meydan", t: "Arkadaşınla soru çöz, fikir tartış.", img: "/img/meydan.webp", c: ["Alçak sesle sohbet", "İkili masalar"] },
  { e: "Kahve barı", t: "Mola burada. Her girişte ikram.", img: "/img/bar.webp", c: ["Çay, filtre kahve, latte", "Üyeye özel fiyat"] },
  { e: "Kırtasiye", t: "Dosyanı gönder, çıkışta al.", img: "/img/kirtasiye.webp", c: ["Fotokopi ve baskı", "Spiral cilt, optik form"] },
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
            <Image src={s.img} alt={s.e} fill sizes="(max-width: 640px) 90vw, 560px" quality={90} className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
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
const per = (p: Pkg) => p.kind === "room_hourly" ? "Saatlik · kapalı oda" : p.kind === "single_entry" ? "Kapanışa kadar" : p.duration_days === 30 ? "30 gün" : p.duration_days === 365 ? "12 ay" : p.duration_days ? `${p.duration_days} gün` : "";
export function PriceSwitch({ packages }: { packages: Pkg[] }) {
  const groups = [
    { k: "uyelik", l: "Üyelik", items: packages.filter((p) => p.kind === "membership") },
    { k: "giris", l: "Giriş", items: packages.filter((p) => p.kind === "single_entry") },
    { k: "oda", l: "Oda", items: packages.filter((p) => p.kind === "room_hourly") },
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
      <p className="-mt-4 max-w-[620px] text-center text-[15px] text-muted">{cur.k === "oda" ? "Kapısı kapanan kendi odan: tek başına ya da çalışma arkadaşınla. Saatlik kiralanır, üyelere indirimli; ödeme gelişte kasada." : cur.k === "uyelik" ? "Her gün geliyorsan aylık, sınav yılındaysan yıllık en ekonomik seçenek. Sabahları çalışanlara sabah üyeliği." : "Önce bir gün dene. Haftada 2–3 gün geliyorsan 10'lu kart girişi 180 ₺'ye düşürür."}</p>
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
              <div className="display text-[44px] leading-none">{tl(p.price)}{p.kind === "room_hourly" && <span className="ml-1 text-[18px] font-medium text-muted">/ saat</span>}</div>
              {p.features.length > 0 && (
                <ul className="flex flex-col gap-3 border-t border-line pt-6">
                  {p.features.map((f) => <li key={f} className="flex items-start gap-2.5 text-[15px] leading-snug"><Check size={17} strokeWidth={2.4} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />{f}</li>)}
                </ul>
              )}
              <div className="mt-auto flex flex-col gap-2 pt-2">
                {p.kind === "room_hourly" ? <a href="/odalar" className="inline-flex min-h-10 w-full items-center justify-center rounded-full border border-brand text-[15px] font-medium text-brand transition-colors hover:bg-brand hover:text-white">Oda ayır</a> :
                <a href="#onkayit" onClick={() => pickPackage(p.name)} className={`inline-flex min-h-10 w-full items-center justify-center rounded-full text-[15px] font-medium transition-colors ${p.highlight ? "bg-brand text-white hover:bg-brand-dark" : "border border-brand text-brand hover:bg-brand hover:text-white"}`}>{p.name} için ön kayıt</a>}
                {p.max_installments > 1 && <p className="text-center text-[13px] text-subtle">Karta {p.max_installments} taksit</p>}
              </div>
            </article>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
