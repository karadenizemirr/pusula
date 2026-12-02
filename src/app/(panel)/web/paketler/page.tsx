import { Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { tl } from "@/lib/format";
import { CATEGORY } from "@/lib/ops";
import { toggleProductWeb } from "../actions";
import { PackageWebForm } from "../forms";

export const dynamic = "force-dynamic";

export default async function SitePaketler() {
  const supabase = await createClient();
  const [{ data: pk }, { data: pr }] = await Promise.all([
    supabase.from("packages").select("code, name, kind, price, on_sale, web_visible, web_highlight, web_badge, web_blurb, web_features").order("sort"),
    supabase.from("products").select("id, name, category, price, on_sale, web_visible").order("category").order("sort"),
  ]);
  return (
    <>
      <PageHeader title="Fiyat kartları ve menü" sub="Fiyatlar Paketler ve Ürünler sayfasından gelir; burada yalnızca sitedeki görünümü düzenlenir." />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {(pk ?? []).filter((p) => p.on_sale).map((p) => (
            <Card key={p.code}>
              <CardTitle sub={tl(Number(p.price))}>{p.name}</CardTitle>
              <PackageWebForm p={{ ...p, web_features: p.web_features ?? [] }} />
            </Card>
          ))}
          <p className="px-1 text-[12.5px] text-subtle">Satışta olmayan paketler sitede de görünmez. Tek giriş ve üyelikler fiyat kartlarında; kulüp paketleri Deneme Kulübü sayfasında; dolap ek hizmetlerde çıkar.</p>
        </div>
        <Card pad={false}>
          <div className="p-5 pb-2"><CardTitle sub="Gözü kapalı ürünler menüde görünmez">Menü</CardTitle></div>
          {(pr ?? []).filter((p) => p.on_sale).map((p) => (
            <div key={p.id} className={`flex items-center gap-3 border-b border-soft px-5 py-2.5 last:border-0 ${p.web_visible ? "" : "opacity-50"}`}>
              <span className="flex-1 text-[14px]">{p.name}<span className="ml-2 text-[12px] text-subtle">{CATEGORY[p.category] ?? p.category}</span></span>
              <span className="tnum text-[13.5px] font-semibold">{tl(Number(p.price))}</span>
              <form action={toggleProductWeb}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="v" value={p.web_visible ? "0" : "1"} />
                <button aria-label={p.web_visible ? `${p.name}: sitede gizle` : `${p.name}: sitede göster`} className="rounded-lg p-1.5 text-muted hover:bg-soft">{p.web_visible ? <Eye size={16} /> : <EyeOff size={16} />}</button></form>
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
