import Link from "next/link";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5 ${className}`}>{children}</section>;
}

export function CardTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[17px] font-bold">{children}</h2>
      {right}
    </div>
  );
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        {sub && <div className="text-[13px] text-muted">{sub}</div>}
        <h1 className="font-display text-[28px] font-bold">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}

const btnBase = "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border-[1.5px] px-4 text-[15px] font-semibold transition-colors disabled:opacity-50";
const variants = {
  primary: "border-brand bg-brand text-white hover:bg-brand-dark",
  secondary: "border-line bg-white text-ink hover:border-muted",
  danger: "border-[#E7A69C] bg-white text-[#9B2C1F] hover:bg-[#FDE7E4]",
};
type V = keyof typeof variants;

export function Button({ variant = "secondary", className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: V }) {
  return <button className={`${btnBase} ${variants[variant]} ${className}`} {...p} />;
}

export function LinkButton({ href, variant = "secondary", children }: { href: string; variant?: V; children: React.ReactNode }) {
  return <Link href={href} className={`${btnBase} ${variants[variant]}`}>{children}</Link>;
}

const badgeStyles: Record<string, string> = {
  Aktif: "bg-brand-tint text-brand-dark",
  "İçeride": "bg-brand-tint text-brand-dark",
  Bitiyor: "bg-[#FFF4C2] text-[#6B5400]",
  Bekliyor: "bg-[#FFF4C2] text-[#6B5400]",
  Donduruldu: "bg-[#ECEAE4] text-muted",
  "Süresi doldu": "bg-[#FDE7E4] text-[#9B2C1F]",
  Aday: "bg-[#EDE9FE] text-[#5B3BB0]",
};
export function Badge({ children }: { children: string }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold ${badgeStyles[children] ?? "bg-soft text-muted"}`}>{children}</span>;
}

export function Bar({ pct, light = false }: { pct: number; light?: boolean }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-soft">
      <div className={`h-full rounded-full ${light ? "bg-[#7C95FF]" : "bg-brand"}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      {children}
      {hint && <span className="text-[12.5px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls = "min-h-11 w-full rounded-[10px] border-[1.5px] border-line bg-white px-3 text-[15px] font-normal text-ink outline-none focus:border-brand";

export function Avatar({ text, tone = "blue", size = 44 }: { text: string; tone?: "blue" | "red"; size?: number }) {
  return (
    <div className={`flex shrink-0 items-center justify-center rounded-full font-bold ${tone === "red" ? "bg-[#FDE7E4] text-[#9B2C1F]" : "bg-brand-tint text-brand-dark"}`} style={{ width: size, height: size, fontSize: size / 2.8 }}>
      {text}
    </div>
  );
}
