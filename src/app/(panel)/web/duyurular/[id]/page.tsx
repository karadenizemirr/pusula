import { notFound } from "next/navigation";
import { ExternalLink, Trash } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Alert, Button, PageHeader } from "@/components/ui";
import { SITE_URL } from "@/lib/site";
import { deletePost } from "../../actions";
import { PostForm } from "../../forms";

export const dynamic = "force-dynamic";

export default async function Yazi({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string; tur?: string }> }) {
  const { id } = await params; const { kaydedildi, tur } = await searchParams;
  const supabase = await createClient();
  const [{ data: events }, { data: cats }] = await Promise.all([
    supabase.from("events").select("id, title, starts_at").eq("cancelled", false).gte("starts_at", new Date(Date.now() - 864e5).toISOString()).order("starts_at").limit(50),
    supabase.from("posts").select("category").not("category", "is", null),
  ]);
  const categories = [...new Set((cats ?? []).map((c) => c.category as string))];
  const crumb = { href: "/web/duyurular", label: "Blog ve duyurular" };
  if (id === "yeni") return <><PageHeader title={tur === "duyuru" ? "Yeni duyuru" : "Yeni blog yazısı"} crumb={crumb} /><div className="max-w-3xl"><PostForm kind={tur === "duyuru" ? "duyuru" : "blog"} events={events ?? []} categories={categories} /></div></>;
  const { data: p } = await supabase.from("posts").select("id, title, slug, excerpt, body, cover_url, published, published_at, kind, category, pinned, event_id, views, likes").eq("id", id).maybeSingle();
  if (!p) notFound();
  const url = `${SITE_URL}/${p.kind === "blog" ? "blog" : "duyurular"}/${p.slug}`;
  return (
    <>
      <PageHeader title={p.title} crumb={crumb} sub={`${p.views} okunma · ${p.likes} beğeni`}
        actions={<>{p.published && <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold"><ExternalLink size={16} aria-hidden="true" />Sitede gör</a>}
          <form action={deletePost}><input type="hidden" name="id" value={p.id} /><Button variant="danger" icon={Trash}>Sil</Button></form></>} />
      <div className="flex max-w-3xl flex-col gap-4">{kaydedildi && <Alert tone="ok">Kaydedildi.</Alert>}<PostForm p={p} events={events ?? []} categories={categories} /></div>
    </>
  );
}
