import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { currentStaff } from "@/lib/auth";
import { ProductsBoard, type Product } from "./board";

export const dynamic = "force-dynamic";

export default async function Urunler() {
  const supabase = await createClient();
  const [{ data }, me, { data: sold }, { data: moved }] = await Promise.all([
    supabase.from("products").select("*").order("category").order("sort").order("name"), currentStaff(),
    supabase.from("sale_items").select("product_id").not("product_id", "is", null), supabase.from("stock_movements").select("product_id"),
  ]);
  const usedIds = new Set([...(sold ?? []), ...(moved ?? [])].map((x) => x.product_id));
  const admin = me?.role === "admin";
  const products: Product[] = (data ?? []).map((p) => ({
    id: p.id, name: p.name, category: p.category, unit: p.unit, on_sale: p.on_sale, track_stock: p.track_stock, stock: p.stock, min_stock: p.min_stock ?? null,
    price: Number(p.price), member_price: p.member_price == null ? null : Number(p.member_price), cost: p.cost == null ? null : Number(p.cost), used: usedIds.has(p.id),
  }));
  return (
    <>
      <PageHeader title="Ürünler" sub={admin ? "Adisyonda satılan bar, atıştırmalık, kırtasiye ve fotokopi kalemleri" : "Fiyatları yalnızca yönetici değiştirebilir"} />
      <ProductsBoard products={products} admin={admin} />
    </>
  );
}
