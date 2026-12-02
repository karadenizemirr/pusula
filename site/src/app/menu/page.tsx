import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSite } from "@/lib/data";
import { MENU_CATS, tl } from "@/lib/format";
import { PageHero } from "@/components/page-hero";
import { Reveal } from "@/components/reveal";
import { Wrap } from "@/components/ui";

export const revalidate = 300;
export const metadata: Metadata = { title: "Menü", description: "Pusula kahve barı, atıştırmalık, fotokopi ve kırtasiye fiyatları.", alternates: { canonical: "/menu" } };
const ORDER = ["bar", "atistirmalik", "fotokopi", "kirtasiye", "diger"];

export default async function Menu() {
  const d = await getSite();
  if (!d.site.show_menu || !d.menu.length) notFound();
  const groups = ORDER.map((c) => ({ c, items: d.menu.filter((m) => m.category === c) })).filter((g) => g.items.length);
  const hasMember = d.menu.some((m) => m.member_price != null);
  return (
    <>
      <PageHero dark eyebrow="MENÜ" title={<>Mola <span className="text-accent">burada</span> verilir.</>} lead="Her girişte bir çay ya da filtre kahve bizden. Fiyatlara KDV dahil." />
      <section className="py-20">
        <Wrap className="grid gap-x-14 gap-y-12 md:grid-cols-2">
          {groups.map((g, gi) => (
            <Reveal key={g.c} delay={gi * 0.05} className="flex flex-col">
              <h2 className="display mb-4 text-[24px]">{MENU_CATS[g.c] ?? g.c}</h2>
              <ul className="flex flex-col">
                {g.items.map((m) => (
                  <li key={m.name} className="flex items-baseline gap-3 border-b border-line py-3.5 text-[16px]">
                    <span className="font-medium">{m.name}</span>
                    <span aria-hidden="true" className="flex-1 translate-y-[-4px] border-b-2 border-dotted border-line" />
                    <span className="tnum whitespace-nowrap font-semibold">{tl(m.price)}{m.unit !== "adet" && <span className="font-normal text-muted"> / {m.unit}</span>}</span>
                    {hasMember && <span className="tnum w-[76px] whitespace-nowrap text-right text-[14px] font-semibold text-brand">{m.member_price != null ? tl(m.member_price) : ""}</span>}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </Wrap>
        {hasMember && <Wrap><p className="mt-8 text-[14px] text-muted"><span className="font-semibold text-brand">Mavi fiyatlar</span> üyelere özeldir.</p></Wrap>}
      </section>
    </>
  );
}
