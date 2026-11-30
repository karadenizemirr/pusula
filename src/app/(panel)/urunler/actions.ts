"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const n = (v: FormDataEntryValue | null) => { const s = String(v ?? "").replace(",", ".").trim(); return s === "" ? null : Number(s); };

export async function saveProduct(_: unknown, f: FormData) {
  const supabase = await createClient();
  const id = String(f.get("id"));
  const price = n(f.get("price"));
  if (price == null || price < 0) return { error: "Fiyat hatalı." };
  const add = n(f.get("stock_add")) ?? 0;
  const { data: cur } = await supabase.from("products").select("stock, track_stock").eq("id", id).single();
  const { error, data } = await supabase.from("products").update({
    price, member_price: n(f.get("member_price")), on_sale: f.get("on_sale") === "on",
    ...(cur?.track_stock && add ? { stock: (cur.stock ?? 0) + Math.round(add) } : {}),
  }).eq("id", id).select("id");
  if (error || !data?.length) return { error: "Kaydedilemedi. Ürünleri yalnızca yönetici değiştirebilir." };
  revalidatePath("/urunler"); revalidatePath("/adisyon");
  return { ok: "Kaydedildi" };
}

export async function addProduct(_: unknown, f: FormData) {
  const supabase = await createClient();
  const name = String(f.get("name") || "").trim();
  const price = n(f.get("price"));
  if (name.length < 2 || price == null) return { error: "Ad ve fiyat gerekli." };
  const { error } = await supabase.from("products").insert({
    name, category: String(f.get("category")), price, member_price: n(f.get("member_price")), unit: String(f.get("unit") || "adet"),
    track_stock: f.get("track_stock") === "on", stock: f.get("track_stock") === "on" ? n(f.get("stock")) ?? 0 : null, sort: 99,
  });
  if (error) return { error: "Eklenemedi. Ürünleri yalnızca yönetici ekleyebilir." };
  revalidatePath("/urunler"); revalidatePath("/adisyon");
  return { ok: "Ürün eklendi." };
}
