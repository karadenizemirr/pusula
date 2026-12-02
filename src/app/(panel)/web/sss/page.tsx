import { ArrowDown, ArrowUp, Plus, Trash } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { deleteFaq, moveFaq } from "../actions";
import { FaqForm } from "../forms";

export const dynamic = "force-dynamic";

export default async function Sss() {
  const supabase = await createClient();
  const { data } = await supabase.from("faqs").select("id, question, answer, published, sort").order("sort").order("created_at");
  const list = data ?? [];
  return (
    <>
      <PageHeader title="Sıkça sorulan sorular" sub="Sitedeki SSS bölümü; sırayı oklarla değiştirin" />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card pad={false}>
          {list.map((f, i) => (
            <div key={f.id} className={`flex gap-3 border-b border-soft px-5 py-4 last:border-0 ${f.published ? "" : "opacity-60"}`}>
              <div className="flex flex-col gap-1">
                <form action={moveFaq}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="dir" value="up" /><button disabled={i === 0} aria-label="Yukarı taşı" className="rounded-lg p-1 text-subtle hover:bg-soft disabled:opacity-30"><ArrowUp size={15} /></button></form>
                <form action={moveFaq}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="dir" value="down" /><button disabled={i === list.length - 1} aria-label="Aşağı taşı" className="rounded-lg p-1 text-subtle hover:bg-soft disabled:opacity-30"><ArrowDown size={15} /></button></form>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="text-[15px] font-semibold">{f.question}{!f.published && <span className="ml-2 text-[12px] font-normal text-subtle">gizli</span>}</span>
                <span className="text-[13.5px] text-muted">{f.answer}</span>
                <FaqForm f={f} />
              </div>
              <form action={deleteFaq}><input type="hidden" name="id" value={f.id} /><button aria-label="Soruyu sil" className="rounded-lg p-1.5 text-subtle hover:bg-bad-tint hover:text-bad"><Trash size={15} /></button></form>
            </div>
          ))}
        </Card>
        <Card><CardTitle icon={Plus}>Yeni soru</CardTitle><FaqForm sort={list.length + 1} /></Card>
      </div>
    </>
  );
}
