import Link from "next/link";
import { ArrowRight } from "lucide-react";

type Kind = "primary" | "ghost" | "dark" | "yellow" | "light";
const K: Record<Kind, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark shadow-[0_10px_30px_-10px_rgba(47,91,255,.7)]",
  ghost: "bg-white text-ink border-[1.5px] border-line hover:border-ink",
  dark: "bg-night text-white hover:bg-black",
  yellow: "bg-accent text-night hover:bg-[#FFC800] shadow-[0_10px_30px_-12px_rgba(255,210,63,.8)]",
  light: "border-[1.5px] border-white/40 text-white hover:bg-white/10",
};
export function Btn({ href, children, kind = "primary", big, arrow, icon, external, className = "", onClick }: { href: string; children: React.ReactNode; kind?: Kind; big?: boolean; arrow?: boolean; icon?: React.ReactNode; external?: boolean; className?: string; onClick?: () => void }) {
  const cls = `group inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full font-semibold transition-all duration-300 active:scale-[.97] ${big ? "min-h-14 px-7 text-[16px]" : "min-h-12 px-5 text-[15px]"} ${K[kind]} ${className}`;
  const inner = <>{icon}<span>{children}</span>{arrow && <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />}</>;
  return external ? <a href={href} target="_blank" rel="noreferrer" className={cls} onClick={onClick}>{inner}</a> : <Link href={href} className={cls} onClick={onClick}>{inner}</Link>;
}
export const Eyebrow = ({ children, light }: { children: React.ReactNode; light?: boolean }) => (
  <div className={`flex items-center gap-2.5 text-[13px] font-bold tracking-[.16em] ${light ? "text-accent" : "text-brand"}`}>
    <span aria-hidden="true" className={`h-[2px] w-6 rounded-full ${light ? "bg-accent" : "bg-brand"}`} />{children}
  </div>
);
export function SectionHead({ eyebrow, title, lead, light, center }: { eyebrow: string; title: React.ReactNode; lead?: React.ReactNode; light?: boolean; center?: boolean }) {
  return (
    <div className={`flex flex-col gap-4 ${center ? "items-center text-center" : ""}`}>
      <Eyebrow light={light}>{eyebrow}</Eyebrow>
      <h2 className={`display text-[34px] leading-[1.1] sm:text-[46px] ${light ? "text-white" : "text-ink"}`}>{title}</h2>
      {lead && <p className={`max-w-[620px] text-[17px] leading-relaxed sm:text-[18px] ${light ? "text-white/75" : "text-muted"}`}>{lead}</p>}
    </div>
  );
}
export const Wrap = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`mx-auto w-full max-w-[1200px] px-5 sm:px-8 ${className}`}>{children}</div>;
export const Chip = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <span className={`inline-flex min-h-8 items-center rounded-full bg-paper px-3 text-[13.5px] font-semibold ${className}`}>{children}</span>;
