import { Check } from "lucide-react";
import type { Pkg } from "@/lib/data";
import { tl } from "@/lib/format";
import { Btn } from "./ui";
import { Item, Stagger } from "./reveal";

const per = (p: Pkg) => p.kind === "single_entry" ? "Kapanışa kadar" : p.duration_days === 30 ? "30 gün" : p.duration_days === 365 ? "12 ay" : p.duration_days ? `${p.duration_days} gün` : "";

export function Pricing({ packages }: { packages: Pkg[] }) {
  const main = packages.filter((p) => ["single_entry", "membership"].includes(p.kind));
  return (
    <Stagger className="grid gap-5 md:grid-cols-3">
      {main.map((p) => {
        const hi = p.highlight;
        return (
          <Item key={p.code} className="h-full">
            <article className={`relative flex h-full flex-col gap-6 rounded-[28px] p-8 transition-all duration-300 hover:-translate-y-1.5 ${hi ? "bg-brand text-white shadow-[0_30px_70px_-25px_rgba(47,91,255,.75)]" : "border-[1.5px] border-line bg-white hover:border-ink hover:shadow-[0_24px_50px_-28px_rgba(13,15,26,.35)]"}`}>
              {hi && <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-white/10 blur-2xl" />}
              <div className="flex min-h-7 items-start">{p.badge && <span className="display rounded-full bg-accent px-3 py-1.5 text-[11px] tracking-wide text-night">{p.badge}</span>}</div>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-[20px] font-bold">{p.name}</h3>
                <div className="display whitespace-nowrap text-[40px] leading-[1.05] lg:text-[44px]">{tl(p.price)}</div>
                <div className={`text-[15px] font-semibold ${hi ? "text-accent" : "text-brand"}`}>{p.blurb || per(p)}</div>
              </div>
              {p.features.length > 0 && (
                <ul className={`flex flex-col gap-3 border-t pt-5 ${hi ? "border-white/25" : "border-line"}`}>
                  {p.features.map((f) => <li key={f} className="flex items-start gap-2.5 text-[15.5px] leading-snug"><Check size={19} strokeWidth={2.6} className={`mt-px shrink-0 ${hi ? "text-accent" : "text-brand"}`} aria-hidden="true" />{f}</li>)}
                </ul>
              )}
              {p.max_installments > 1 && <p className={`text-[13.5px] ${hi ? "text-white/80" : "text-muted"}`}>Karta {p.max_installments} taksit imkânı</p>}
              <div className="mt-auto"><Btn href="/#onkayit" kind={hi ? "yellow" : "ghost"} className="w-full">Ön kayıt ol</Btn></div>
            </article>
          </Item>
        );
      })}
    </Stagger>
  );
}
