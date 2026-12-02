import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPost } from "@/lib/data";
import { fmt } from "@/lib/format";
import { Body } from "@/lib/body";
import { Btn, Wrap } from "@/components/ui";

export const revalidate = 300;
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPost((await params).slug).catch(() => null);
  if (!p) return { title: "Duyuru bulunamadı" };
  return { title: p.title, description: p.excerpt ?? undefined, alternates: { canonical: `/duyurular/${p.slug}` }, openGraph: { type: "article", title: p.title, description: p.excerpt ?? undefined, ...(p.cover_url ? { images: [p.cover_url] } : {}) } };
}

export default async function Duyuru({ params }: P) {
  const p = await getPost((await params).slug);
  if (!p) notFound();
  return (
    <article className="pb-24">
      <Wrap className="flex max-w-[820px] flex-col gap-6 pt-12 sm:pt-16">
        <Link href="/duyurular" className="inline-flex items-center gap-2 self-start text-[14.5px] font-semibold text-brand"><ArrowLeft size={17} aria-hidden="true" />Duyurular</Link>
        {p.published_at && <span className="text-[14px] font-semibold text-muted">{fmt(p.published_at, { day: "numeric", month: "long", year: "numeric" })}</span>}
        <h1 className="display text-[36px] leading-[1.1] sm:text-[52px]">{p.title}</h1>
        {p.excerpt && <p className="text-[19px] leading-relaxed text-muted">{p.excerpt}</p>}
      </Wrap>
      {p.cover_url && <Wrap className="my-10 max-w-[1000px]"><div className="relative aspect-[16/9] overflow-hidden rounded-[28px]"><Image src={p.cover_url} alt="" fill priority sizes="(max-width: 1000px) 100vw, 1000px" className="object-cover" /></div></Wrap>}
      <Wrap className="mt-8 max-w-[820px]"><Body text={p.body} /><div className="mt-10 border-t border-line pt-8"><Btn href="/#onkayit" arrow>Ön kayıt ol</Btn></div></Wrap>
    </article>
  );
}
