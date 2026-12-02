import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Megaphone } from "lucide-react";
import { getPosts } from "@/lib/data";
import { fmt } from "@/lib/format";
import { PageHero } from "@/components/page-hero";
import { Item, Stagger } from "@/components/reveal";
import { Wrap } from "@/components/ui";

export const revalidate = 300;
export const metadata: Metadata = { title: "Duyurular", description: "Pusula Kütüphane & Kafe'den haberler, kampanyalar ve duyurular.", alternates: { canonical: "/duyurular" } };

export default async function Duyurular() {
  const posts = await getPosts();
  return (
    <>
      <PageHero eyebrow="DUYURULAR" title="Pusula'dan haberler." lead="Açılış haberleri, sınav dönemi saatleri, kampanyalar ve yeni etkinlikler." />
      <section className="py-20">
        <Wrap>
          {posts.length ? (
            <Stagger className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <Item key={p.slug} className="h-full">
                  <Link href={`/duyurular/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border-[1.5px] border-line transition-colors hover:border-ink">
                    <div className="relative aspect-[16/10] overflow-hidden bg-paper">{p.cover_url ? <Image src={p.cover_url} alt="" fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover transition-transform duration-700 group-hover:scale-105" /> : <div className="grain flex size-full items-center justify-center bg-brand"><Megaphone size={44} className="text-white/90" aria-hidden="true" /></div>}</div>
                    <div className="flex flex-1 flex-col gap-2.5 p-6">{p.published_at && <span className="text-[13px] font-semibold text-brand">{fmt(p.published_at, { day: "numeric", month: "long", year: "numeric" })}</span>}<h2 className="text-[19px] font-bold leading-snug">{p.title}</h2>{p.excerpt && <p className="line-clamp-3 text-[15px] text-muted">{p.excerpt}</p>}</div>
                  </Link>
                </Item>
              ))}
            </Stagger>
          ) : <p className="rounded-3xl bg-paper px-6 py-16 text-center text-[16px] text-muted">Henüz duyuru yok.</p>}
        </Wrap>
      </section>
    </>
  );
}
