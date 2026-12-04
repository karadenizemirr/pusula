import { Coffee, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { currentStaff } from "@/lib/auth";
import { CATEGORY } from "@/lib/ops";
import { AddProductForm, ProductRow } from "./forms";

export const dynamic = "force-dynamic";

export default async function Urunler() {
  const supabase = await createClient();
  const [{ data }, me, { data: sold }, { data: moved }] = await Promise.all([supabase.from("products").select("*").order("category").order("sort"), currentStaff(), supabase.from("sale_items").select("product_id").not("product_id", "is", null), supabase.from("stock_movements").select("product_id")]);
  const usedIds = new Set([...(sold ?? []), ...(moved ?? [])].map((x) => x.product_id));
  const admin = me?.role === "admin";
  const products = (data ?? []).map((p) => ({ ...p, price: Number(p.price), member_price: p.member_price == null ? null : Number(p.member_price), cost: p.cost == null ? null : Number(p.cost), used: usedIds.has(p.id) }));
  const low = products.filter((p) => p.track_stock && (p.stock ?? 0) <= 5 && p.on_sale);
  return (
    <>
      <PageHeader title="Ürünler" sub={admin ? "Adisyonda satılan bar, kırtasiye ve fotokopi kalemleri" : "Fiyatları yalnızca yönetici değiştirebilir"} />
      {low.length > 0 && <p role="status" className="rounded-xl border border-[#F2D28B] bg-warn-tint px-4 py-3 text-[13.5px] font-medium text-warn">Stoğu azalan {low.length} ürün: {low.map((p) => `${p.name} (${p.stock})`).join(", ")}</p>}
      {Object.keys(CATEGORY).filter((c) => products.some((p) => p.category === c)).map((c) => (
        <Card key={c} pad={false}>
          <div className="p-5 pb-2"><CardTitle icon={Coffee}>{CATEGORY[c]}</CardTitle></div>
          {products.filter((p) => p.category === c).map((p) => <ProductRow key={p.id} p={p} admin={admin} />)}
        </Card>
      ))}
      {admin && <Card><CardTitle icon={Plus}>Yeni ürün</CardTitle><AddProductForm /></Card>}
    </>
  );
}
