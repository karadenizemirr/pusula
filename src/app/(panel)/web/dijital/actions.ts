"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { revalidateSite } from "@/lib/site";

type R = { ok: string } | { error: string };
const MAX = 2 * 1024 * 1024;
const done = async () => { revalidatePath("/web/dijital"); await revalidateSite(); };
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export async function saveDigital(f: FormData): Promise<R> {
  const supabase = await createClient();
  const id = String(f.get("id") ?? "");
  const name = String(f.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Ürün adı gerekli." };
  const slug = (String(f.get("slug") ?? "").trim() || name).toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  const color = String(f.get("color") ?? "#2F5BFF");
  const priceS = String(f.get("price") ?? "").trim();
  const price = priceS ? Number(priceS.replace(/\./g, "").replace(",", ".")) : null;
  if (price != null && (isNaN(price) || price < 0)) return { error: "Fiyat hatalı." };
  const web = String(f.get("website") ?? "").trim();
  const row: Record<string, unknown> = {
    name, slug, color: /^#[0-9a-f]{6}$/i.test(color) ? color : "#2F5BFF",
    tagline: String(f.get("tagline") ?? "").trim() || null, description: String(f.get("description") ?? "").trim() || null,
    audience: String(f.get("audience") ?? "").split(",").map((x) => x.trim()).filter(Boolean), features: lines(String(f.get("features") ?? "")),
    price, price_note: String(f.get("price_note") ?? "").trim() || null, website: web ? (/^https?:\/\//.test(web) ? web : `https://${web}`) : null,
    active: f.get("active") === "on",
  };
  if (f.get("remove_logo") === "1") row.logo_url = null;
  const file = f.get("logo") as File | null;
  if (file && file.size) {
    if (file.size > MAX) return { error: "Logo en fazla 2 MB olabilir." };
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) return { error: "PNG, JPG, WebP ya da SVG yükleyin." };
    const ext = file.type === "image/svg+xml" ? "svg" : file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `dijital/${slug}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("site").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) return { error: "Logo yüklenemedi. Web sitesi yetkiniz olduğundan emin olun." };
    row.logo_url = supabase.storage.from("site").getPublicUrl(path).data.publicUrl;
  }
  const q = id ? supabase.from("digital_products").update(row).eq("id", id).select("id") : supabase.from("digital_products").insert(row).select("id");
  const { data, error } = await q;
  if (error?.code === "23505") return { error: "Bu kısa adla bir ürün zaten var." };
  if (error || !data?.length) return { error: "Kaydedilemedi. Yönetici ya da web yetkisi gerekir." };
  await done();
  return { ok: id ? "Ürün güncellendi." : "Ürün eklendi." };
}

export async function deleteDigital(id: string): Promise<R> {
  const supabase = await createClient();
  const { data } = await supabase.from("digital_products").delete().eq("id", id).select("id");
  if (!data?.length) return { error: "Silinemedi." };
  await done();
  return { ok: "Ürün silindi." };
}

export async function moveDigital(id: string, dir: -1 | 1): Promise<R> {
  const supabase = await createClient();
  const { data: all } = await supabase.from("digital_products").select("id, sort").order("sort").order("name");
  if (!all) return { error: "Sıralanamadı." };
  const i = all.findIndex((x) => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return { ok: "" };
  [all[i], all[j]] = [all[j], all[i]];
  await Promise.all(all.map((x, k) => supabase.from("digital_products").update({ sort: k + 1 }).eq("id", x.id)));
  await done();
  return { ok: "Sıra güncellendi." };
}
