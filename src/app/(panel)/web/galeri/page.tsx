import { ArrowDown, ArrowUp, Images, Trash, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button, Card, CardTitle, Empty, PageHeader, inputCls } from "@/components/ui";
import { deleteGallery, moveGallery, updateGallery } from "../actions";
import { GalleryUpload } from "../forms";

export const dynamic = "force-dynamic";

export default async function Galeri() {
  const supabase = await createClient();
  const { data } = await supabase.from("gallery").select("id, url, alt, published, sort").order("sort").order("created_at");
  const list = data ?? [];
  return (
    <>
      <PageHeader title="Galeri" sub="Sitedeki “Pusula'ya bir bakış” bölümü. Görsel yoksa 3D tasarım görselleri gösterilir." />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card pad={false}>
          {list.length ? <div className="grid gap-4 p-5 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">
            {list.map((g, i) => (
              <div key={g.id} className={`flex flex-col gap-2.5 rounded-2xl border border-line p-2.5 ${g.published ? "" : "opacity-60"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.url} alt={g.alt} className="aspect-[4/3] w-full rounded-xl object-cover" />
                <form action={updateGallery} className="flex flex-col gap-2">
                  <input type="hidden" name="id" value={g.id} />
                  <input name="alt" defaultValue={g.alt} aria-label="Görsel açıklaması" className={inputCls} />
                  <div className="flex items-center justify-between gap-2"><label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="published" defaultChecked={g.published} className="accent-brand" />Sitede</label><Button>Kaydet</Button></div>
                </form>
                <div className="flex items-center justify-between border-t border-soft pt-2">
                  <div className="flex gap-1">
                    <form action={moveGallery}><input type="hidden" name="id" value={g.id} /><input type="hidden" name="dir" value="up" /><button disabled={i === 0} aria-label="Öne al" className="rounded-lg p-1.5 text-subtle hover:bg-soft disabled:opacity-30"><ArrowUp size={15} /></button></form>
                    <form action={moveGallery}><input type="hidden" name="id" value={g.id} /><input type="hidden" name="dir" value="down" /><button disabled={i === list.length - 1} aria-label="Arkaya al" className="rounded-lg p-1.5 text-subtle hover:bg-soft disabled:opacity-30"><ArrowDown size={15} /></button></form>
                  </div>
                  <form action={deleteGallery}><input type="hidden" name="id" value={g.id} /><input type="hidden" name="url" value={g.url} /><button aria-label="Görseli sil" className="rounded-lg p-1.5 text-subtle hover:bg-bad-tint hover:text-bad"><Trash size={15} /></button></form>
                </div>
              </div>
            ))}
          </div> : <Empty icon={Images} title="Galeri boş">Açılışta gerçek fotoğrafları yükleyin. İlk görsel büyük gösterilir.</Empty>}
        </Card>
        <Card><CardTitle icon={Upload}>Görsel yükle</CardTitle><GalleryUpload /></Card>
      </div>
    </>
  );
}
