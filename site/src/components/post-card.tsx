import Image from "next/image";
import Link from "next/link";
import type { PostLite } from "@/lib/data";
import { fmt } from "@/lib/format";
import { Mark } from "./compass";

export const postHref = (p: Pick<PostLite, "kind" | "slug">) => (p.kind === "blog" ? `/blog/${p.slug}` : `/duyurular/${p.slug}`);
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const THEMES = [
  { bg: "bg-brand", fg: "text-white", mark: "#FFD23F" },
  { bg: "bg-night", fg: "text-white", mark: "#2F5BFF" },
  { bg: "bg-accent", fg: "text-ink", mark: "#17181C" },
  { bg: "bg-[#E9E4D8]", fg: "text-ink", mark: "#2F5BFF" },
];

/** Kapak görseli yoksa kategoriye göre marka kapağı üretir. */
export function Cover({ p, sizes, priority }: { p: PostLite; sizes: string; priority?: boolean }) {
  if (p.cover_url) return <Image src={p.cover_url} alt="" fill priority={priority} sizes={sizes} className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />;
  const key = p.category || p.kind;
  const t = THEMES[hash(key) % THEMES.length];
  const rot = (hash(p.slug) % 7) * 45 - 135;
  return (
    <div className={`absolute inset-0 overflow-hidden ${t.bg} ${t.fg}`}>
      <div className="absolute -bottom-[18%] -right-[8%] w-[62%] opacity-95 transition-transform duration-700 group-hover:rotate-[8deg]" style={{ transform: `rotate(${rot}deg)` }}>
        <Mark color={t.mark} className="h-auto w-full" />
      </div>
      <span className="num absolute left-6 top-6 text-[12px] uppercase tracking-[.08em] opacity-80">{p.kind === "blog" ? "Pusula Blog" : "Duyuru"}</span>
      <span className="absolute bottom-6 left-6 max-w-[60%] text-[22px] font-semibold leading-tight tracking-[-0.02em]">{key === "blog" ? "Blog" : key === "duyuru" ? "Duyuru" : key}</span>
    </div>
  );
}

export function Meta({ p, light }: { p: PostLite; light?: boolean }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-2 text-[13px] ${light ? "text-white/65" : "text-subtle"}`}>
      {p.category && <span className={`font-semibold ${light ? "text-accent" : "text-brand"}`}>{p.category}</span>}
      {p.category && <span aria-hidden="true">·</span>}
      {p.published_at && <span>{fmt(p.published_at, { day: "numeric", month: "long" })}</span>}
      <span aria-hidden="true">·</span>
      <span>{p.minutes} dk okuma</span>
    </div>
  );
}

export function PostCard({ p, big }: { p: PostLite; big?: boolean }) {
  return (
    <Link href={postHref(p)} className={`group flex h-full overflow-hidden rounded-[28px] bg-paper transition-shadow duration-300 hover:shadow-[0_18px_50px_-24px_rgba(23,24,28,.35)] ${big ? "flex-col lg:flex-row" : "flex-col"}`}>
      <div className={`relative overflow-hidden ${big ? "aspect-[16/10] lg:aspect-auto lg:w-[58%]" : "aspect-[16/10]"}`}><Cover p={p} sizes={big ? "(max-width: 1024px) 100vw, 650px" : "(max-width: 768px) 100vw, 380px"} priority={big} /></div>
      <div className={`flex flex-1 flex-col gap-3 ${big ? "p-8 sm:p-10 lg:justify-center" : "p-7"}`}>
        {p.pinned && <span className="num self-start rounded-full bg-accent px-2.5 py-1 text-[10.5px] text-ink">SABİT</span>}
        <Meta p={p} />
        <h3 className={`font-semibold leading-snug tracking-[-0.02em] ${big ? "text-[28px] sm:text-[34px]" : "text-[20px]"}`}>{p.title}</h3>
        {p.excerpt && <p className={`text-muted ${big ? "text-[17px] leading-relaxed" : "line-clamp-2 text-[15px]"}`}>{p.excerpt}</p>}
        <span className="mt-auto pt-2 text-[15px] text-brand group-hover:underline">Devamını oku ›</span>
      </div>
    </Link>
  );
}
