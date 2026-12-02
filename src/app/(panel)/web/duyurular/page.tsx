import Link from "next/link";
import { Newspaper, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, Empty, LinkButton, PageHeader } from "@/components/ui";
import { date } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Duyurular() {
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("id, title, slug, excerpt, published, published_at, updated_at, cover_url").order("created_at", { ascending: false });
  return (
    <>
      <PageHeader title="Duyurular" sub="Sitedeki haberler ve kampanya duyuruları" actions={<LinkButton href="/web/duyurular/yeni" icon={Plus} variant="primary">Yeni duyuru</LinkButton>} />
      <Card pad={false}>
        {data?.length ? data.map((p) => (
          <Link key={p.id} href={`/web/duyurular/${p.id}`} className="flex flex-wrap items-center gap-4 border-b border-soft px-5 py-4 last:border-0 hover:bg-[#FAFAF8]">
            <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-brand-tint">{p.cover_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.cover_url} alt="" className="size-full object-cover" />}</div>
            <div className="flex min-w-0 flex-1 flex-col"><span className="text-[15px] font-semibold">{p.title}</span><span className="truncate text-[13px] text-muted">{p.excerpt ?? `${SITE_URL.replace("https://", "")}/duyurular/${p.slug}`}</span></div>
            <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${p.published ? "bg-ok-tint text-ok" : "bg-soft text-muted"}`}>{p.published ? `Yayında · ${date(p.published_at ?? p.updated_at)}` : "Taslak"}</span>
          </Link>
        )) : <Empty icon={Newspaper} title="Henüz duyuru yok">Açılış haberi, sınav dönemi uzun saatleri ya da kampanyalar için duyuru yazın.</Empty>}
      </Card>
    </>
  );
}
