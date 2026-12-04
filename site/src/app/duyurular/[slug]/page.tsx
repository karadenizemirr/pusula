import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getPost } from "@/lib/data";
import { Article, articleJsonLd } from "@/components/article";

export const revalidate = 300;
type P = { params: Promise<{ slug: string }> };
const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://pusula-site-tawny.vercel.app";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPost((await params).slug).catch(() => null);
  if (!p) return { title: "Duyuru bulunamadı" };
  return { title: p.title, description: p.excerpt ?? undefined, alternates: { canonical: `/duyurular/${p.slug}` }, openGraph: { type: "article", title: p.title, description: p.excerpt ?? undefined, ...(p.cover_url ? { images: [p.cover_url] } : {}) } };
}

export default async function Duyuru({ params }: P) {
  const p = await getPost((await params).slug);
  if (!p) notFound();
  if (p.kind === "blog") permanentRedirect(`/blog/${p.slug}`);
  return <><Article p={p} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(p, BASE)) }} /></>;
}
