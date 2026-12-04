import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { CountUp } from "./dash";
import { GROUPS, DAILY } from "./nav";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Card({ children, className = "", pad = true }: { children: React.ReactNode; className?: string; pad?: boolean }) {
  return <section className={cx("rise flex flex-col gap-4 rounded-2xl border border-line bg-white shadow-card", pad && "p-5", className)}>{children}</section>;
}

export function CardTitle({ children, right, sub, icon: Icon }: { children: React.ReactNode; right?: React.ReactNode; sub?: React.ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {Icon && <span className="flex size-9 items-center justify-center rounded-xl bg-brand-tint text-brand"><Icon size={17} aria-hidden="true" /></span>}
        <div className="flex flex-col">
          <h2 className="text-[15.5px] font-semibold tracking-tight">{children}</h2>
          {sub && <p className="text-[13px] text-subtle">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

/* Başlığa göre menüdeki simgeyi ve grubu bulur: her sayfa kendiliğinden aynı görünür */
const ALIAS: Record<string, string> = { "Paketler ve fiyatlar": "/paketler", "Bugün kaç saat?": "/siralama", "Fiyat kartları ve menü": "/web/paketler", "Sıkça sorulan sorular": "/web/sss", "Web sitesi": "/web", "Rezervasyonlar": "/rezervasyonlar", "Paket sat": "/uyeler", "Yeni üye": "/uyeler", "Yeni duyuru": "/web/duyurular", "Yeni blog yazısı": "/web/duyurular" };
function metaOf(title: string) {
  const all = [...DAILY.map((i) => ({ i, g: "Günlük" })), ...GROUPS.flatMap((g) => g.items.map((i) => ({ i, g: g.title })))];
  const hit = all.find((x) => x.i.href === ALIAS[title]) ?? all.find((x) => x.i.label === title) ?? all.find((x) => title.startsWith(x.i.label) || x.i.label.startsWith(title));
  return hit ? { icon: hit.i.icon, group: hit.g } : null;
}

export function PageHeader({ title, sub, actions, crumb, icon }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode; crumb?: { href: string; label: string }; icon?: LucideIcon }) {
  const meta = metaOf(title);
  const Icon = icon ?? meta?.icon;
  return (
    <header className="rise relative overflow-hidden rounded-3xl border border-line bg-white px-5 py-5 shadow-card sm:px-7 sm:py-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-20 -top-28 size-72 rounded-full bg-brand/[0.08] blur-3xl" />
        <div className="absolute -bottom-32 right-1/3 size-64 rounded-full bg-accent/[0.12] blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(#0D0F1A0D_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(90deg,transparent_40%,#000)]" />
      </div>
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {Icon && <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-night text-accent shadow-[0_8px_20px_-8px_rgba(13,15,26,.5)] sm:flex"><Icon size={22} aria-hidden="true" /></span>}
          <div className="flex min-w-0 flex-col gap-1">
            {crumb ? <Link href={crumb.href} className="text-[12.5px] font-semibold text-subtle hover:text-ink">← {crumb.label}</Link>
              : meta && <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-subtle">{meta.group}</span>}
            <h1 className="text-[24px] font-semibold leading-tight tracking-tight sm:text-[28px]">{title}</h1>
            {sub && <div className="text-[14px] text-muted">{sub}</div>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

const btnBase = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-[14px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap";
const variants = {
  primary: "bg-brand text-white shadow-[0_1px_0_rgba(255,255,255,.15)_inset,0_1px_2px_rgba(47,91,255,.35)] hover:bg-brand-dark",
  secondary: "border border-line bg-white text-ink shadow-card hover:bg-soft",
  ghost: "text-muted hover:bg-soft hover:text-ink",
  danger: "border border-[#F3C7C0] bg-white text-bad hover:bg-bad-tint",
  dark: "bg-night text-white hover:bg-night-2",
};
type V = keyof typeof variants;

export function Button({ variant = "secondary", icon: Icon, className = "", children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: V; icon?: LucideIcon }) {
  return <button className={cx(btnBase, variants[variant], className)} {...p}>{Icon && <Icon size={16} aria-hidden="true" />}{children}</button>;
}

export function LinkButton({ href, variant = "secondary", icon: Icon, children, className = "" }: { href: string; variant?: V; icon?: LucideIcon; children: React.ReactNode; className?: string }) {
  return <Link href={href} className={cx(btnBase, variants[variant], className)}>{Icon && <Icon size={16} aria-hidden="true" />}{children}</Link>;
}

const badgeStyles: Record<string, [string, string]> = {
  Aktif: ["bg-ok-tint text-ok", "bg-ok"],
  "İçeride": ["bg-brand-tint text-brand-dark", "bg-brand"],
  Bitiyor: ["bg-warn-tint text-warn", "bg-[#E0A100]"],
  Bekliyor: ["bg-warn-tint text-warn", "bg-[#E0A100]"],
  Donduruldu: ["bg-soft text-muted", "bg-subtle"],
  "Süresi doldu": ["bg-bad-tint text-bad", "bg-bad"],
  Aday: ["bg-violet-tint text-violet", "bg-violet"],
  Geldi: ["bg-ok-tint text-ok", "bg-ok"],
  Gelmedi: ["bg-bad-tint text-bad", "bg-bad"],
  "İptal": ["bg-soft text-muted", "bg-subtle"],
  Bekleniyor: ["bg-brand-tint text-brand-dark", "bg-brand"],
};
export function Badge({ children }: { children: string }) {
  const [c, d] = badgeStyles[children] ?? ["bg-soft text-muted", "bg-subtle"];
  return <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-semibold leading-none", c)}><span className={cx("size-1.5 rounded-full", d)} aria-hidden="true" />{children}</span>;
}

export function Bar({ pct, light = false, tone }: { pct: number; light?: boolean; tone?: "warn" | "bad" }) {
  const p = Math.min(100, Math.max(0, pct));
  const color = tone === "bad" ? "bg-bad" : tone === "warn" ? "bg-[#E0A100]" : light ? "bg-[#8EA4FF]" : "bg-brand";
  return <div className="h-1.5 overflow-hidden rounded-full bg-soft" role="presentation"><div className={cx("h-full rounded-full transition-[width]", color)} style={{ width: `${p}%` }} /></div>;
}

/* "12.400 ₺" gibi metinleri sayıya çevirir: göstergeler sayarak artsın */
function asCount(v: React.ReactNode): { n: number; kind: "num" | "tl" } | null {
  if (typeof v === "number" && isFinite(v)) return { n: v, kind: "num" };
  if (typeof v === "string") { const m = v.match(/^(-?[\d.]+)(,\d+)? ₺$/); if (m) return { n: Number(m[1].replace(/\./g, "")), kind: "tl" }; }
  return null;
}

export function Stat({ label, value, sub, icon: Icon, tone = "brand", children }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: LucideIcon; tone?: "brand" | "ok" | "warn" | "violet" | "accent"; children?: React.ReactNode }) {
  const tones = { brand: "bg-brand-tint text-brand", ok: "bg-ok-tint text-ok", warn: "bg-warn-tint text-warn", violet: "bg-violet-tint text-violet", accent: "bg-[#FFF6CC] text-[#7A5D00]" };
  const bars = { brand: "bg-brand", ok: "bg-ok", warn: "bg-[#E0A100]", violet: "bg-violet", accent: "bg-accent" };
  const c = asCount(value);
  return (
    <section className="rise lift relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-card">
      <span className={cx("absolute inset-x-0 top-0 h-1 opacity-80", bars[tone])} aria-hidden="true" />
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        {Icon && <span className={cx("flex size-9 items-center justify-center rounded-xl", tones[tone])}><Icon size={17} aria-hidden="true" /></span>}
      </div>
      <div className="text-[30px] font-semibold leading-none tracking-tight">{c ? <CountUp value={c.n} kind={c.kind} /> : <span className="tnum">{value}</span>}</div>
      {sub && <div className="text-[12.5px] text-subtle">{sub}</div>}
      {children}
    </section>
  );
}

export function Delta({ value, suffix = "" }: { value: number; suffix?: string }) {
  if (!isFinite(value) || value === 0) return <span className="text-subtle">değişim yok</span>;
  const up = value > 0;
  return <span className={cx("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] font-semibold", up ? "bg-ok-tint text-ok" : "bg-bad-tint text-bad")}>{up ? "▲" : "▼"} {Math.abs(value)}{suffix}</span>;
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink">
      {label}
      {children}
      {hint && <span className="text-[12px] font-normal text-subtle">{hint}</span>}
    </label>
  );
}

export const inputCls = "min-h-11 w-full rounded-xl border border-line bg-white px-3 text-[14px] font-normal text-ink shadow-[0_1px_2px_rgba(13,15,26,.04)] outline-none transition placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:bg-soft";

export function Avatar({ text, tone = "blue", size = 40 }: { text: string; tone?: "blue" | "red" | "violet" | "gray"; size?: number }) {
  const t = { blue: "bg-brand-tint text-brand-dark", red: "bg-bad-tint text-bad", violet: "bg-violet-tint text-violet", gray: "bg-soft text-muted" }[tone];
  return <div className={cx("flex shrink-0 items-center justify-center rounded-full font-semibold", t)} style={{ width: size, height: size, fontSize: Math.round(size / 2.7) }} aria-hidden="true">{text}</div>;
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2.5 px-4 py-12 text-center">
      <span className="relative flex size-16 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-dashed border-line" aria-hidden="true" />
        <span className="flex size-11 items-center justify-center rounded-full bg-gradient-to-b from-brand-tint to-white text-brand shadow-card"><Icon size={20} aria-hidden="true" /></span>
      </span>
      <p className="text-[15px] font-semibold">{title}</p>
      {children && <div className="max-w-sm text-[13px] leading-relaxed text-subtle">{children}</div>}
    </div>
  );
}

export function Segmented({ items, active }: { items: { href: string; label: string; key: string; count?: number }[]; active: string }) {
  return (
    <nav className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1 shadow-card" aria-label="Filtre">
      {items.map((i) => (
        <Link key={i.key} href={i.href} aria-current={active === i.key ? "page" : undefined}
          className={cx("flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13.5px] font-semibold transition-colors", active === i.key ? "bg-night text-white shadow-[0_4px_12px_-4px_rgba(13,15,26,.45)]" : "text-muted hover:bg-soft hover:text-ink")}>
          {i.label}{i.count != null && <span className={cx("tnum rounded-md px-1.5 text-[11px]", active === i.key ? "bg-white/15" : "bg-soft")}>{i.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export const th = "whitespace-nowrap border-b border-line bg-[#FAFAF8] px-4 py-3 text-left text-[11.5px] font-semibold uppercase tracking-[0.06em] text-subtle first:rounded-tl-2xl last:rounded-tr-2xl";
export const td = "border-b border-soft px-4 py-3.5 text-[14px] transition-colors group-hover:bg-[#FAFAF8]";

export function Alert({ tone, children }: { tone: "error" | "ok"; children: React.ReactNode }) {
  return <p role={tone === "error" ? "alert" : "status"} className={cx("rounded-xl px-3.5 py-2.5 text-[13px] font-medium", tone === "error" ? "bg-bad-tint text-bad" : "bg-ok-tint text-ok")}>{children}</p>;
}
