import "server-only";

export type Pkg = { code: string; name: string; kind: string; price: number; duration_days: number | null; freeze_days: number; max_installments: number; blurb: string | null; features: string[]; badge: string | null; highlight: boolean };
export type MenuItem = { name: string; category: string; price: number; member_price: number | null; unit: string };
export type Ev = { id: string; title: string; kind: string; starts_at: string; ends_at: string | null; location: string; description: string | null; capacity: number | null; registration: boolean; left: number | null };
export type PostLite = { slug: string; title: string; excerpt: string | null; cover_url: string | null; published_at: string | null };
export type Post = PostLite & { body: string };
export type Site = {
  hero_title: string; hero_sub: string; opening_date: string | null; phone: string; whatsapp: string; address: string; map_url: string; instagram: string;
  hours_weekday: string; hours_weekend: string; hours_note: string;
  banner: { active: boolean; label: string; text: string; link_text: string; link: string; until: string | null };
  form_open: boolean; form_note: string; exams: string[]; show_leaderboard: boolean; show_menu: boolean; deneme_url: string;
  deneme?: { single_price?: number; tyt?: string; lgs?: string; note?: string };
  seo: { title: string; description: string; image: string };
};
export type SiteData = {
  site: Site; capacity: { odak: number; meydan: number } | null; discounts: { pct: number; code: string; label: string; packages: string[] }[] | null;
  packages: Pkg[]; menu: MenuItem[]; events: Ev[]; faqs: { q: string; a: string }[]; gallery: { url: string; alt: string }[]; posts: PostLite[];
  leaderboard: { name: string; exam: string | null; minutes: number }[];
};

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function rpc<T>(fn: string, body: object = {}, cache = true): Promise<T> {
  if (process.env.SITE_PREVIEW_DATA) {
    const fs = await import("node:fs/promises");
    const all = JSON.parse(await fs.readFile(process.env.SITE_PREVIEW_DATA, "utf8"));
    if (fn === "site_data") return all as T;
    if (fn === "site_posts") return all.posts as T;
    if (fn === "site_post") return (all.posts.find((p: Post) => p.slug === (body as { p_slug: string }).p_slug) ?? null) as T;
    if (fn === "site_seat_map" && all.seat_map) return all.seat_map as T;
    return { ok: true } as T;
  }
  const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    ...(cache ? { next: { revalidate: 300, tags: ["site"] } } : { cache: "no-store" as const }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error((data && (data.message as string)) || "Bağlantı hatası");
  return data as T;
}

export const getSite = () => rpc<SiteData>("site_data");
export const getPosts = () => rpc<PostLite[]>("site_posts");
export const getPost = (slug: string) => rpc<Post | null>("site_post", { p_slug: slug });
