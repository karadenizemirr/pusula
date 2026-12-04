"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const fmtNum = (n: number) => new Intl.NumberFormat("tr-TR").format(Math.round(n));
const fmtTL = (n: number) => `${fmtNum(n)} ₺`;
const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Sayıyı sıfırdan hedefe sayarak gösterir; değer değişince yeni değere kayar */
export function CountUp({ value, kind = "num", className }: { value: number; kind?: "num" | "tl" | "pct" | "dur"; className?: string }) {
  const [v, setV] = useState(value);
  const from = useRef(0);
  useEffect(() => {
    if (reduce()) { setV(value); from.current = value; return; }
    const start = performance.now(), a = from.current, d = 900;
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / d), e = 1 - Math.pow(1 - k, 3);
      setV(a + (value - a) * e);
      if (k < 1) raf = requestAnimationFrame(step); else from.current = value;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  const m = Math.round(v);
  const s = kind === "tl" ? fmtTL(v) : kind === "pct" ? `%${m}` : kind === "dur" ? (m >= 60 ? `${Math.floor(m / 60)} sa ${m % 60} dk` : `${m} dk`) : fmtNum(v);
  return <span className={`tnum ${className ?? ""}`}>{s}</span>;
}

/** Noktalardan yumuşak eğri (Catmull-Rom → Bezier) */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

const TONE = { brand: "#2F5BFF", ok: "#0E8A5F", violet: "#5B3BB0", accent: "#E0A100" } as const;

/** Göstergelerin altındaki küçük alan grafiği */
export function AreaSpark({ values, tone = "brand", label }: { values: number[]; tone?: keyof typeof TONE; label: string }) {
  const id = useId().replace(/:/g, "");
  const W = 240, H = 56, max = Math.max(1, ...values), min = Math.min(0, ...values);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * W, H - 4 - ((v - min) / (max - min || 1)) * (H - 10)] as [number, number]);
  const line = smooth(pts), last = pts[pts.length - 1];
  const c = TONE[tone];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-14 w-full overflow-visible" role="img" aria-label={label}>
      <defs><linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity=".22" /><stop offset="100%" stopColor={c} stopOpacity="0" /></linearGradient></defs>
      {line && <path d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#g${id})`} className="dash-fade" />}
      {line && <path d={line} fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" pathLength={1} className="dash-draw" />}
      {last && <circle cx={last[0]} cy={last[1]} r="3.5" fill="#fff" stroke={c} strokeWidth="2" vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

/** Saatlik doluluk: bugün (alan) ve son 4 haftanın aynı günü (kesikli çizgi); üzerine gelince ayrıntı */
export function HourlyArea({ hours, today, avg, capacity, nowHour }: { hours: number[]; today: number[]; avg: number[]; capacity: number; nowHour: number }) {
  const id = useId().replace(/:/g, "");
  const [hover, setHover] = useState<number | null>(null);
  const W = 760, H = 260, pl = 34, pr = 12, pt = 16, pb = 28;
  const top = Math.max(10, Math.ceil(Math.max(capacity * 0.5, ...today, ...avg) / 10) * 10);
  const x = (i: number) => pl + (i / (hours.length - 1)) * (W - pl - pr);
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / top);
  const upto = Math.max(0, hours.findIndex((h) => h > nowHour) === -1 ? hours.length - 1 : hours.findIndex((h) => h > nowHour) - 1);
  const tPts = today.slice(0, upto + 1).map((v, i) => [x(i), y(v)] as [number, number]);
  const aPts = avg.map((v, i) => [x(i), y(v)] as [number, number]);
  const tLine = smooth(tPts), aLine = smooth(aPts);
  const nowI = hours.indexOf(nowHour);
  const ticks = [0, Math.round(top / 2), top];
  const hi = hover ?? (nowI >= 0 ? nowI : null);
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - pl) / (W - pl - pr)) * (hours.length - 1));
    setHover(Math.max(0, Math.min(hours.length - 1, i)));
  };
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none" role="img" aria-label="Saatlik doluluk: bugün ve son dört haftanın aynı günü ortalaması" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <defs><linearGradient id={`h${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2F5BFF" stopOpacity=".28" /><stop offset="100%" stopColor="#2F5BFF" stopOpacity="0" /></linearGradient></defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} stroke="#EFEDE7" strokeDasharray={t ? "3 5" : undefined} />
            <text x={pl - 10} y={y(t)} textAnchor="end" dominantBaseline="central" style={{ font: "500 11px var(--font-inter)", fill: "#8A8D99" }}>{t}</text>
          </g>
        ))}
        {capacity <= top && <g><line x1={pl} x2={W - pr} y1={y(capacity)} y2={y(capacity)} stroke="#C2341F" strokeDasharray="4 4" opacity=".45" /><text x={W - pr} y={y(capacity) - 6} textAnchor="end" style={{ font: "600 10.5px var(--font-inter)", fill: "#C2341F", opacity: .7 }}>kapasite {capacity}</text></g>}
        {aLine && <path d={aLine} fill="none" stroke="#0D0F1A" strokeOpacity=".35" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" />}
        {tLine && <path d={`${tLine} L${tPts[tPts.length - 1][0]},${y(0)} L${tPts[0][0]},${y(0)} Z`} fill={`url(#h${id})`} className="dash-fade" />}
        {tLine && <path d={tLine} fill="none" stroke="#2F5BFF" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="dash-draw" />}
        {nowI >= 0 && <g><line x1={x(nowI)} x2={x(nowI)} y1={pt} y2={y(0)} stroke="#FFD23F" strokeWidth="2" /><circle cx={x(nowI)} cy={y(today[nowI])} r="6" fill="#FFD23F" stroke="#0D0F1A" strokeWidth="2" /><circle cx={x(nowI)} cy={y(today[nowI])} r="6" fill="none" stroke="#FFD23F" className="dash-ping" /></g>}
        {hover != null && hover !== nowI && <g><line x1={x(hover)} x2={x(hover)} y1={pt} y2={y(0)} stroke="#0D0F1A" strokeOpacity=".15" /><circle cx={x(hover)} cy={y(hover <= upto ? today[hover] : avg[hover])} r="4.5" fill="#fff" stroke="#2F5BFF" strokeWidth="2" /></g>}
        {hours.map((h, i) => (
          <text key={h} x={x(i)} y={H - 8} textAnchor="middle" style={{ font: `${h === nowHour ? 700 : 500} 11px var(--font-inter)`, fill: h === nowHour ? "#0D0F1A" : "#8A8D99" }}>{h}</text>
        ))}
      </svg>
      {hi != null && (
        <div className="pointer-events-none absolute top-1 rounded-xl bg-night px-3 py-2 text-[12px] text-white shadow-pop transition-[left] duration-100"
          style={{ left: `clamp(0px, calc(${(x(hi) / W) * 100}% - 70px), calc(100% - 140px))`, width: 140 }}>
          <div className="font-semibold">{hours[hi]}.00{hi === nowI ? " · şimdi" : ""}</div>
          <div className="tnum flex justify-between text-white/80"><span>Bugün</span><b className="text-white">{hi <= upto ? today[hi] : "—"}</b></div>
          <div className="tnum flex justify-between text-white/80"><span>Ortalama</span><b className="text-white">{avg[hi].toFixed(1)}</b></div>
        </div>
      )}
    </div>
  );
}

export type DayRev = { day: string; label: string; paket: number; adisyon: number };

/** Son 14 günün geliri: paket (koyu) + adisyon (açık) üst üste */
export function RevenueBars({ days }: { days: DayRev[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.paket + d.adisyon));
  const top = Math.ceil(max / 1000) * 1000 || 1000;
  return (
    <div className="flex flex-col gap-2">
      <div className="relative flex h-56 items-end gap-1 sm:h-64 sm:gap-1.5" onPointerLeave={() => setHover(null)}>
        {[0.5, 1].map((f) => <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#EFEDE7]" style={{ bottom: `${f * 100}%` }} aria-hidden="true" />)}
        {days.map((d, i) => {
          const t = d.paket + d.adisyon, last = i === days.length - 1;
          return (
            <button key={d.day} type="button" onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
              className="group relative flex h-full flex-1 flex-col justify-end outline-none" aria-label={`${d.label}: paket ${fmtTL(d.paket)}, adisyon ${fmtTL(d.adisyon)}`}>
              <span className="dash-grow flex w-full flex-col justify-end overflow-hidden rounded-md" style={{ height: `${Math.max(2, (t / top) * 100)}%`, animationDelay: `${i * 30}ms` }}>
                <span className={`w-full ${last ? "bg-[#FFD23F]" : "bg-[#C9D4FF] group-hover:bg-[#AFC0FF]"}`} style={{ height: t ? `${(d.adisyon / t) * 100}%` : 0 }} />
                <span className={`w-full ${last ? "bg-night" : "bg-brand group-hover:bg-brand-dark"}`} style={{ height: t ? `${(d.paket / t) * 100}%` : 0 }} />
              </span>
              {hover === i && (
                <span className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-10 w-36 -translate-x-1/2 rounded-xl bg-night px-3 py-2 text-left text-[12px] text-white shadow-pop" style={{ bottom: `calc(${(t / top) * 100}% + 8px)` }}>
                  <b className="block">{d.label}</b>
                  <span className="tnum flex justify-between text-white/80">Paket<b className="text-white">{fmtTL(d.paket)}</b></span>
                  <span className="tnum flex justify-between text-white/80">Adisyon<b className="text-white">{fmtTL(d.adisyon)}</b></span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex gap-1.5">{days.map((d, i) => <span key={d.day} className={`tnum flex-1 text-center text-[10.5px] ${i === days.length - 1 ? "font-bold text-ink" : "text-subtle"}`}>{d.label.split(" ")[0]}</span>)}</div>
    </div>
  );
}

export type Part = { label: string; value: number; color: string };

/** Halka grafik: gelirin kaynaklara dağılımı */
export function Donut({ parts, center }: { parts: Part[]; center: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const R = 54, C = 2 * Math.PI * R;
  let acc = 0;
  const segs = parts.map((p) => { const s = { ...p, off: acc, len: (p.value / total) * C }; acc += s.len; return s; });
  const h = hover != null ? parts[hover] : null;
  return (
    <div className="flex flex-col items-center gap-5">
      <svg viewBox="0 0 140 140" className="size-40 shrink-0 -rotate-90" role="img" aria-label={`Gelir dağılımı: ${parts.map((p) => `${p.label} ${Math.round((p.value / total) * 100)}%`).join(", ")}`}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="#F1F0EC" strokeWidth="16" />
        {segs.map((s, i) => s.len > 0 && (
          <circle key={s.label} cx="70" cy="70" r={R} fill="none" stroke={s.color} strokeWidth={hover === i ? 20 : 16}
            strokeDasharray={`${Math.max(0, s.len - 2)} ${C}`} strokeDashoffset={-s.off} className="cursor-pointer transition-[stroke-width] duration-150"
            onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} />
        ))}
        <g className="rotate-90" style={{ transformOrigin: "70px 70px" }}>
          <text x="70" y="64" textAnchor="middle" style={{ font: "500 10.5px var(--font-inter)", fill: "#8A8D99" }}>{h ? h.label : "Toplam"}</text>
          <text x="70" y="82" textAnchor="middle" className="tnum" style={{ font: "700 15px var(--font-inter)", fill: "#0D0F1A" }}>{h ? fmtTL(h.value) : center}</text>
        </g>
      </svg>
      <ul className="flex w-full flex-col gap-2.5">
        {parts.map((p, i) => (
          <li key={p.label} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} className={`flex items-center gap-2.5 rounded-lg px-2 py-1 text-[13.5px] transition-colors ${hover === i ? "bg-soft" : ""}`}>
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden="true" />
            <span className="flex-1 text-muted">{p.label}</span>
            <span className="tnum font-semibold">{fmtTL(p.value)}</span>
            <span className="tnum w-10 text-right text-[12px] text-subtle">%{Math.round((p.value / total) * 100)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Koyu banttaki canlı doluluk halkası */
export function OccRing({ pct, inside, total }: { pct: number; inside: number; total: number }) {
  const R = 46, C = 2 * Math.PI * R, p = Math.min(100, Math.max(0, pct));
  const color = p >= 90 ? "#FF6B57" : p >= 70 ? "#FFD23F" : "#7C9BFF";
  return (
    <div className="relative size-[112px] shrink-0 sm:size-[132px]">
      <svg viewBox="0 0 110 110" className="size-full -rotate-90" role="img" aria-label={`Doluluk yüzde ${p}`}>
        <circle cx="55" cy="55" r={R} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="9" />
        <circle cx="55" cy="55" r={R} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(C * p) / 100} ${C}`} className="dash-ring" style={{ ["--c" as string]: C }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <CountUp value={inside} className="text-[28px] font-semibold leading-none text-white sm:text-[34px]" />
        <span className="tnum mt-1 text-[12px] text-white/55">/ {total} kişi</span>
      </div>
    </div>
  );
}

/** Saat: dakikada bir güncellenir */
export function LiveClock() {
  const fmt = () => new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(new Date());
  const [t, setT] = useState<string | null>(null);
  useEffect(() => { setT(fmt()); const i = setInterval(() => setT(fmt()), 15_000); return () => clearInterval(i); }, []);
  return <span className="tnum" suppressHydrationWarning>{t ?? " "}</span>;
}

/** Sayfayı belirli aralıklarla tazeler (sekme görünürken); "Canlı · x sn önce" etiketi */
export function LiveRefresh({ every = 60 }: { every?: number }) {
  const router = useRouter();
  const [ago, setAgo] = useState(0);
  const last = useRef(Date.now());
  useEffect(() => {
    const tick = setInterval(() => {
      const s = Math.round((Date.now() - last.current) / 1000);
      setAgo(s);
      if (s >= every && document.visibilityState === "visible") { last.current = Date.now(); setAgo(0); router.refresh(); }
    }, 5000);
    const vis = () => { if (document.visibilityState === "visible" && Date.now() - last.current > every * 1000) { last.current = Date.now(); setAgo(0); router.refresh(); } };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(tick); document.removeEventListener("visibilitychange", vis); };
  }, [every, router]);
  const label = useMemo(() => (ago < 10 ? "az önce" : ago < 60 ? `${ago} sn önce` : `${Math.floor(ago / 60)} dk önce`), [ago]);
  return (
    <button type="button" onClick={() => { last.current = Date.now(); setAgo(0); router.refresh(); }} title="Şimdi yenile"
      className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12.5px] font-medium text-white/80 ring-1 ring-white/10 hover:bg-white/15">
      <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#4ADE9B] opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-[#4ADE9B]" /></span>
      Canlı · {label}
    </button>
  );
}
