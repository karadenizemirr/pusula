import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Bearing } from "./compass";

type Kind = "primary" | "ghost" | "dark" | "yellow" | "light";
const K: Record<Kind, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  ghost: "border border-brand text-brand hover:bg-brand hover:text-white",
  dark: "bg-ink text-white hover:bg-black",
  yellow: "bg-white text-ink hover:bg-white/85",
  light: "border border-white/40 text-white hover:bg-white/10",
};
export function Btn({ href, children, kind = "primary", big, arrow, icon, external, className = "", onClick }: { href: string; children: React.ReactNode; kind?: Kind; big?: boolean; arrow?: boolean; icon?: React.ReactNode; external?: boolean; className?: string; onClick?: () => void }) {
  const cls = `group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-colors duration-200 active:scale-[.98] ${big ? "min-h-12 px-6 text-[17px]" : "min-h-10 px-[18px] text-[15px]"} ${K[kind]} ${className}`;
  const inner = <>{icon}<span>{children}</span>{arrow && <ChevronRight size={17} className="-mr-1 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />}</>;
  return external ? <a href={href} target="_blank" rel="noreferrer" className={cls} onClick={onClick}>{inner}</a> : <Link href={href} className={cls} onClick={onClick}>{inner}</Link>;
}
/** Apple tarzı metin bağlantısı: "Daha fazla bilgi ›" */
export function More({ href, children, light, external, className = "" }: { href: string; children: React.ReactNode; light?: boolean; external?: boolean; className?: string }) {
  const cls = `group inline-flex items-center gap-0.5 text-[17px] font-normal ${light ? "text-[#2997FF]" : "text-brand"} hover:underline underline-offset-4 ${className}`;
  const inner = <>{children}<ChevronRight size={17} className="mt-px transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></>;
  return external ? <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a> : <Link href={href} className={cls}>{inner}</Link>;
}
export const Eyebrow = ({ children, light }: { children: React.ReactNode; light?: boolean }) => (
  <div className={`text-[15px] font-semibold sm:text-[17px] ${light ? "text-white/60" : "text-subtle"}`}>{children}</div>
);
export function SectionHead({ eyebrow, title, lead, light, center, deg }: { eyebrow?: string; title: React.ReactNode; lead?: React.ReactNode; light?: boolean; center?: boolean; deg?: number }) {
  return (
    <div className={`flex flex-col gap-3 ${center ? "items-center text-center" : ""}`}>
      {eyebrow && (deg != null ? <div className="pb-1"><Bearing deg={deg} label={eyebrow} light={light} /></div> : <Eyebrow light={light}>{eyebrow}</Eyebrow>)}
      <h2 className={`display text-[36px] leading-[1.08] sm:text-[48px] lg:text-[56px] ${light ? "text-white" : "text-ink"}`}>{title}</h2>
      {lead && <p className={`max-w-[680px] pt-1 text-[17px] leading-[1.5] sm:text-[21px] ${light ? "text-white/65" : "text-muted"}`}>{lead}</p>}
    </div>
  );
}
export const Wrap = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`mx-auto w-full max-w-[1120px] px-5 sm:px-8 ${className}`}>{children}</div>;
export const Chip = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <span className={`inline-flex min-h-8 items-center rounded-full bg-paper px-3 text-[13.5px] font-medium ${className}`}>{children}</span>;
