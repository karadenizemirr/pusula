import "server-only";

export type Pkg = { code: string; name: string; kind: string; price: number; duration_days: number | null; freeze_days: number; max_installments: number; blurb: string | null; features: string[]; badge: string | null; highlight: boolean };
export type MenuItem = { name: string; category: string; price: number; member_price: number | null; unit: string };
export type Ev = { id: string; title: string; kind: string; starts_at: string; ends_at: string | null; location: string; description: string | null; capacity: number | null; registration: boolean; left: number | null; registered?: number; cover_url?: string | null };
export type PostLite = { slug: string; title: string; excerpt: string | null; cover_url: string | null; published_at: string | null; kind: "blog" | "duyuru"; category: string | null; pinned: boolean; minutes: number; likes: number; views: number };
export type Post = PostLite & { body: string; event: Ev | null; related: PostLite[] };
export type EventsData = { upcoming: Ev[]; past: Ev[]; news: PostLite[] };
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

export type SiteExam = {
  id: string; title: string | null; type: "TYT" | "AYT" | "YDT" | "LGS" | "KPSS" | "ARA"; grades: string[]; date: string; time: string; duration: number;
  hall: "meydan" | "odak" | "ikisi"; fee: number | null; capacity: number | null; status: "planned" | "done" | "cancelled"; note: string | null;
  open: boolean; registered: number; publisher: { name: string; logo: string | null; website: string | null } | null;
};
export type SiteRoom = { code: string; name: string; kind: "kapsul" | "rota"; capacity: number; area: number | null; features: string[]; price: number; member_price: number | null; busy: { from: number; to: number }[] };
export type SiteRooms = { open: boolean; opens_on: string | null; date: string; now: string; days: number; first: number; last: number; max_hours: number; rooms: SiteRoom[] };
export type Digital = { slug: string; name: string; tagline: string | null; description: string | null; logo: string | null; color: string; audience: string[]; features: string[]; price: number | null; price_note: string | null; website: string | null };

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function rpc<T>(fn: string, body: object = {}, cache = true): Promise<T> {
  if (process.env.SITE_PREVIEW_DATA) {
    const fs = await import("node:fs/promises");
    const all = JSON.parse(await fs.readFile(process.env.SITE_PREVIEW_DATA, "utf8"));
    if (fn === "site_data") return all as T;
    const posts: Post[] = all.all_posts ?? all.posts;
    if (fn === "site_posts") { const k = (body as { p_kind?: string }).p_kind; return posts.filter((p) => !k || p.kind === k) as T; }
    if (fn === "site_post") { const p = posts.find((x) => x.slug === (body as { p_slug: string }).p_slug); return (p ? { ...p, event: all.events?.[0] ?? null, related: posts.filter((x) => x.kind === p.kind && x.slug !== p.slug).slice(0, 3) } : null) as T; }
    if (fn === "site_events") return { upcoming: all.events ?? [], past: all.past_events ?? [], news: posts.filter((p) => p.kind === "duyuru") } as T;
    if (fn === "site_seat_map" && all.seat_map) return all.seat_map as T;
    if (fn === "site_exams") return (all.exams ?? []) as T;
    if (fn === "site_digital") return (all.digital ?? []) as T;
    if (fn === "site_rooms" && all.rooms) return { ...all.rooms, date: (body as { p_date?: string }).p_date ?? all.rooms.date } as T;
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
export const getPosts = (kind?: "blog" | "duyuru") => rpc<PostLite[]>("site_posts", { p_kind: kind ?? null });
export const getEvents = () => rpc<EventsData>("site_events");
export const getPost = (slug: string) => rpc<Post | null>("site_post", { p_slug: slug });
export const getExams = () => rpc<SiteExam[]>("site_exams").catch(() => [] as SiteExam[]);
export const getDigital = () => rpc<Digital[]>("site_digital").catch(() => [] as Digital[]);
export const getRooms = (date: string | null = null) => rpc<SiteRooms>("site_rooms", { p_date: date }, false).catch(() => null);
