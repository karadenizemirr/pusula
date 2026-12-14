import type { MetadataRoute } from "next";
import { getPosts } from "@/lib/data";
const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://pusula-site-tawny.vercel.app";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getPosts().catch(() => []);
  return [
    ...["", "/rezervasyon", "/odalar", "/deneme-kulubu", "/deneme-takvimi", "/dijital-paketler", "/etkinlikler", "/blog", "/menu", "/kvkk", "/cerez"].map((p) => ({ url: `${BASE}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...posts.map((p) => ({ url: `${BASE}/${p.kind === "blog" ? "blog" : "duyurular"}/${p.slug}`, lastModified: p.published_at ?? undefined, priority: 0.5 })),
  ];
}
