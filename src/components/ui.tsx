import Link from "next/link";
import type { LucideIcon } from "lucide-react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Card({ children, className = "", pad = true }: { children: React.ReactNode; className?: string; pad?: boolean }) {
  return <section className={cx("flex flex-col gap-4 rounded-2xl border border-line bg-white shadow-card", pad && "p-5", className)}>{children}</section>;
}

export function CardTitle({ children, right, sub, icon: Icon }: { children: React.ReactNode; right?: React.ReactNode; sub?: React.ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {Icon && <span className="flex size-8 items-center justify-center rounded-lg bg-soft text-muted"><Icon size={16} aria-hidden="true" /></span>}
        <div className="flex flex-col">
          <h2 className="text-[15px] font-semibold tracking-tight">{children}</h2>
          {sub && <p className="text-[13px] text-subtle">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  );
}

export function PageHeader({ title, sub, actions, crumb }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode; crumb?: { href: string; label: string } }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        {crumb && <Link href={crumb.href} className="text-[13px] font-medium text-subtle hover:text-ink">← {crumb.label}</Link>}
        <h1 className="text-[26px] font-semibold tracking-tight">{title}</h1>
        {sub && <div className="text-[14px] text-muted">{sub}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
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

export function Stat({ label, value, sub, icon: Icon, tone = "brand", children }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: LucideIcon; tone?: "brand" | "ok" | "warn" | "violet" | "accent"; children?: React.ReactNode }) {
  const tones = { brand: "bg-brand-tint text-brand", ok: "bg-ok-tint text-ok", warn: "bg-warn-tint text-warn", violet: "bg-violet-tint text-violet", accent: "bg-[#FFF6CC] text-[#7A5D00]" };
  return (
    <Card className="gap-3">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        {Icon && <span className={cx("flex size-8 items-center justify-center rounded-lg", tones[tone])}><Icon size={16} aria-hidden="true" /></span>}
      </div>
      <div className="tnum text-[28px] font-semibold leading-none tracking-tight">{value}</div>
      {sub && <div className="text-[13px] text-subtle">{sub}</div>}
      {children}
    </Card>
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

export const inputCls = "min-h-10 w-full rounded-xl border border-line bg-white px-3 text-[14px] font-normal text-ink shadow-[0_1px_2px_rgba(13,15,26,.04)] outline-none transition placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10 disabled:bg-soft";

export function Avatar({ text, tone = "blue", size = 40 }: { text: string; tone?: "blue" | "red" | "violet" | "gray"; size?: number }) {
  const t = { blue: "bg-brand-tint text-brand-dark", red: "bg-bad-tint text-bad", violet: "bg-violet-tint text-violet", gray: "bg-soft text-muted" }[tone];
  return <div className={cx("flex shrink-0 items-center justify-center rounded-full font-semibold", t)} style={{ width: size, height: size, fontSize: Math.round(size / 2.7) }} aria-hidden="true">{text}</div>;
}

export function Empty({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-soft text-subtle"><Icon size={20} aria-hidden="true" /></span>
      <p className="text-[14px] font-semibold">{title}</p>
      {children && <div className="max-w-sm text-[13px] text-subtle">{children}</div>}
    </div>
  );
}

export function Segmented({ items, active }: { items: { href: string; label: string; key: string; count?: number }[]; active: string }) {
  return (
    <nav className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1 shadow-card" aria-label="Filtre">
      {items.map((i) => (
        <Link key={i.key} href={i.href} aria-current={active === i.key ? "page" : undefined}
          className={cx("flex min-h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-colors", active === i.key ? "bg-night text-white" : "text-muted hover:bg-soft hover:text-ink")}>
          {i.label}{i.count != null && <span className={cx("tnum rounded-md px-1.5 text-[11px]", active === i.key ? "bg-white/15" : "bg-soft")}>{i.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export const th = "whitespace-nowrap border-b border-line bg-[#FAFAF8] px-4 py-2.5 text-left text-[12px] font-semibold text-subtle first:rounded-tl-2xl last:rounded-tr-2xl";
export const td = "border-b border-soft px-4 py-3 text-[14px]";

export function Alert({ tone, children }: { tone: "error" | "ok"; children: React.ReactNode }) {
  return <p role={tone === "error" ? "alert" : "status"} className={cx("rounded-xl px-3.5 py-2.5 text-[13px] font-medium", tone === "error" ? "bg-bad-tint text-bad" : "bg-ok-tint text-ok")}>{children}</p>;
}
