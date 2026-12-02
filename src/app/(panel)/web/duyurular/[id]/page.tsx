import { notFound } from "next/navigation";
import { ExternalLink, Trash } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Alert, Button, PageHeader } from "@/components/ui";
import { SITE_URL } from "@/lib/site";
import { deletePost } from "../../actions";
import { PostForm } from "../../forms";

export const dynamic = "force-dynamic";

export default async function Duyuru({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string }> }) {
  const { id } = await params; const { kaydedildi } = await searchParams;
  if (id === "yeni") return <><PageHeader title="Yeni duyuru" crumb={{ href: "/web/duyurular", label: "Duyurular" }} /><div className="max-w-3xl"><PostForm /></div></>;
  const supabase = await createClient();
  const { data: p } = await supabase.from("posts").select("id, title, slug, excerpt, body, cover_url, published, published_at").eq("id", id).maybeSingle();
  if (!p) notFound();
  return (
    <>
      <PageHeader title={p.title} crumb={{ href: "/web/duyurular", label: "Duyurular" }}
        actions={<>{p.published && <a href={`${SITE_URL}/duyurular/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold"><ExternalLink size={16} aria-hidden="true" />Sitede gör</a>}
          <form action={deletePost}><input type="hidden" name="id" value={p.id} /><Button variant="danger" icon={Trash}>Sil</Button></form></>} />
      <div className="flex max-w-3xl flex-col gap-4">{kaydedildi && <Alert tone="ok">Duyuru oluşturuldu.</Alert>}<PostForm p={p} /></div>
    </>
  );
}
