import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getPost } from "@/lib/data";
import { Article, articleJsonLd } from "@/components/article";

export const revalidate = 300;
type P = { params: Promise<{ slug: string }> };
const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://pusula-site-tawny.vercel.app";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getPost((await params).slug).catch(() => null);
  if (!p) return { title: "Yazı bulunamadı" };
  return { title: p.title, description: p.excerpt ?? undefined, alternates: { canonical: `/blog/${p.slug}` }, openGraph: { type: "article", title: p.title, description: p.excerpt ?? undefined, publishedTime: p.published_at ?? undefined, ...(p.cover_url ? { images: [p.cover_url] } : {}) } };
}

export default async function BlogPost({ params }: P) {
  const p = await getPost((await params).slug);
  if (!p) notFound();
  if (p.kind !== "blog") permanentRedirect(`/duyurular/${p.slug}`);
  return <><Article p={p} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(p, BASE)) }} /></>;
}
