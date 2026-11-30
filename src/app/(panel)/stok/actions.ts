"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { rpcError } from "@/lib/ops";

const num = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(",", "."));

export async function stockIn(_: unknown, f: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("stock_in", {
    p_product: String(f.get("product_id")), p_qty: Math.round(num(f.get("qty"))), p_unit_cost: num(f.get("unit_cost")) || null,
    p_supplier: String(f.get("supplier_id") || "") || null, p_expense: f.get("as_expense") === "on", p_method: String(f.get("method") || "cash"), p_note: String(f.get("note") || "") || null,
  });
  if (error) return { error: rpcError(error.message) };
  revalidatePath("/stok"); revalidatePath("/urunler"); revalidatePath("/adisyon"); revalidatePath("/giderler");
  return { ok: "Stok girişi kaydedildi." };
}

export async function stockAdjust(_: unknown, f: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("stock_adjust", { p_product: String(f.get("product_id")), p_kind: String(f.get("kind")), p_value: Math.round(num(f.get("value"))), p_note: String(f.get("note") || "") || null });
  if (error) return { error: rpcError(error.message) };
  revalidatePath("/stok"); revalidatePath("/urunler"); revalidatePath("/adisyon");
  return { ok: f.get("kind") === "count" ? `Sayım kaydedildi (fark ${Number(data) > 0 ? "+" : ""}${data}).` : "Kaydedildi." };
}

export async function setMinStock(f: FormData) {
  const supabase = await createClient();
  await supabase.from("products").update({ min_stock: Math.max(0, Math.round(num(f.get("min")))) }).eq("id", String(f.get("id")));
  revalidatePath("/stok");
}
