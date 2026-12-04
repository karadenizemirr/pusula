import Link from "next/link";
import { Eye, Heart, Megaphone, Newspaper, Pin, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, Empty, LinkButton, PageHeader } from "@/components/ui";
import { date } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Yazilar({ searchParams }: { searchParams: Promise<{ tur?: string }> }) {
  const { tur } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("posts").select("id, title, slug, excerpt, published, published_at, updated_at, cover_url, kind, category, pinned, views, likes").order("pinned", { ascending: false }).order("created_at", { ascending: false });
  if (tur === "blog" || tur === "duyuru") q = q.eq("kind", tur);
  const { data } = await q;
  const tab = (v: string | undefined, l: string) => <Link href={v ? `/web/duyurular?tur=${v}` : "/web/duyurular"} className={`rounded-lg px-3 py-1.5 text-[13.5px] font-semibold ${tur === v ? "bg-white shadow-card" : "text-muted"}`}>{l}</Link>;
  return (
    <>
      <PageHeader title="Blog ve duyurular" sub="Sitedeki /blog yazıları ve /etkinlikler sayfasındaki duyurular"
        actions={<><LinkButton href="/web/duyurular/yeni?tur=duyuru" icon={Megaphone}>Yeni duyuru</LinkButton><LinkButton href="/web/duyurular/yeni?tur=blog" icon={Plus} variant="primary">Yeni blog yazısı</LinkButton></>} />
      <div className="flex gap-1 self-start rounded-xl bg-soft p-1">{tab(undefined, "Tümü")}{tab("blog", "Blog")}{tab("duyuru", "Duyurular")}</div>
      <Card pad={false}>
        {data?.length ? data.map((p) => (
          <Link key={p.id} href={`/web/duyurular/${p.id}`} className="flex flex-wrap items-center gap-4 border-b border-soft px-5 py-4 last:border-0 hover:bg-[#FAFAF8]">
            <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-brand-tint">{p.cover_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.cover_url} alt="" className="size-full object-cover" />}</div>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-center gap-2 text-[15px] font-semibold">{p.pinned && <Pin size={14} className="text-brand" aria-label="Sabit" />}{p.title}</span>
              <span className="truncate text-[13px] text-muted">{p.kind === "blog" ? "Blog" : "Duyuru"}{p.category ? ` · ${p.category}` : ""}{p.excerpt ? ` · ${p.excerpt}` : ""}</span>
            </div>
            <span className="flex items-center gap-3 text-[13px] text-muted"><span className="flex items-center gap-1"><Eye size={14} aria-hidden="true" />{p.views}</span><span className="flex items-center gap-1"><Heart size={14} aria-hidden="true" />{p.likes}</span></span>
            <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${p.published ? "bg-ok-tint text-ok" : "bg-soft text-muted"}`}>{p.published ? `Yayında · ${date(p.published_at ?? p.updated_at)}` : "Taslak"}</span>
          </Link>
        )) : <Empty icon={Newspaper} title="Henüz yazı yok">Çalışma teknikleri, sınav rehberleri için blog yazısı; açılış, kampanya ve etkinlikler için duyuru yazın.</Empty>}
      </Card>
    </>
  );
}
