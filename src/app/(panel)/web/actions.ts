"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { revalidateSite, slugify } from "@/lib/site";

type S = { error?: string; ok?: string } | null;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const done = async (...paths: string[]) => { paths.forEach((p) => revalidatePath(p)); await revalidateSite(); };
const MAX = 6 * 1024 * 1024;

async function upload(file: File | null, folder: string) {
  if (!file || !file.size) return null;
  if (file.size > MAX) throw new Error("Görsel en fazla 6 MB olabilir.");
  if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type)) throw new Error("JPG, PNG, WebP ya da AVIF yükleyin.");
  const supabase = await createClient();
  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("site").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error("Görsel yüklenemedi. Web sitesi yetkiniz olduğundan emin olun.");
  return supabase.storage.from("site").getPublicUrl(path).data.publicUrl;
}

export async function saveSite(_: S, f: FormData): Promise<S> {
  const supabase = await createClient();
  const { data: cur } = await supabase.from("settings").select("value").eq("key", "site").maybeSingle();
  const old = (cur?.value ?? {}) as Record<string, unknown>;
  const opening = str(f, "opening_date");
  const until = str(f, "banner_until");
  const wa = str(f, "whatsapp").replace(/\D/g, "");
  const value = {
    ...old,
    hero_title: str(f, "hero_title") || "Hedefine yol al.",
    hero_sub: str(f, "hero_sub"),
    opening_date: opening ? new Date(`${opening}:00+03:00`).toISOString() : null,
    phone: str(f, "phone"),
    whatsapp: wa ? (wa.length === 10 ? `90${wa}` : wa) : "",
    address: str(f, "address"),
    map_url: str(f, "map_url"),
    instagram: str(f, "instagram").replace(/^@/, ""),
    hours_weekday: str(f, "hours_weekday"),
    hours_weekend: str(f, "hours_weekend"),
    hours_note: str(f, "hours_note"),
    banner: { active: f.get("banner_active") === "on", label: str(f, "banner_label"), text: str(f, "banner_text"), link_text: str(f, "banner_link_text"), link: str(f, "banner_link"), until: until ? new Date(`${until}T23:59:00+03:00`).toISOString() : null },
    form_open: f.get("form_open") === "on",
    form_note: str(f, "form_note"),
    show_menu: f.get("show_menu") === "on",
    show_leaderboard: f.get("show_leaderboard") === "on",
    deneme_url: str(f, "deneme_url"),
    deneme: { single_price: Number(str(f, "deneme_single")) || null, tyt: str(f, "deneme_tyt"), lgs: str(f, "deneme_lgs"), note: str(f, "deneme_note") },
    seo: { title: str(f, "seo_title"), description: str(f, "seo_description"), image: (old.seo as { image?: string } | undefined)?.image ?? "" },
  };
  for (const k of ["map_url", "deneme_url"] as const) if (value[k] && !/^https:\/\//.test(value[k])) return { error: "Bağlantılar https:// ile başlamalı." };
  try {
    const img = await upload(f.get("seo_image") as File | null, "seo");
    if (img) value.seo.image = img;
  } catch (e) { return { error: (e as Error).message }; }
  const { data, error } = await supabase.from("settings").update({ value, updated_at: new Date().toISOString() }).eq("key", "site").select();
  if (error || !data?.length) return { error: "Kaydedilemedi. Web sitesi yetkiniz olmayabilir." };
  await done("/web");
  return { ok: "Kaydedildi. Site bir dakika içinde güncellenir." };
}

export async function refreshSite() {
  await revalidateSite();
  revalidatePath("/web");
}

// ---- Duyurular
export async function savePost(_: S, f: FormData): Promise<S> {
  const supabase = await createClient();
  const id = str(f, "id");
  const title = str(f, "title");
  if (title.length < 3) return { error: "Başlık en az 3 karakter olmalı." };
  const slug = slugify(str(f, "slug") || title);
  if (!slug) return { error: "Geçerli bir adres yazın." };
  const published = f.get("published") === "on";
  let cover: string | null | undefined;
  try { cover = await upload(f.get("cover") as File | null, "posts"); } catch (e) { return { error: (e as Error).message }; }
  const kind = str(f, "kind") === "blog" ? "blog" : "duyuru";
  const row: Record<string, unknown> = { title, slug, excerpt: str(f, "excerpt") || null, body: String(f.get("body") ?? ""), published, updated_at: new Date().toISOString(),
    kind, category: str(f, "category") || null, pinned: f.get("pinned") === "on", event_id: str(f, "event_id") || null };
  if (cover) row.cover_url = cover;
  if (f.get("remove_cover") === "on") row.cover_url = null;
  if (published && !str(f, "published_at")) row.published_at = new Date().toISOString();
  const { data: { user } } = await supabase.auth.getUser();
  const q = id ? supabase.from("posts").update(row).eq("id", id).select("id") : supabase.from("posts").insert({ ...row, created_by: user?.id }).select("id");
  const { data, error } = await q;
  if (error) return { error: error.code === "23505" ? "Bu adres başka bir yazıda kullanılıyor." : "Kaydedilemedi. Web sitesi yetkiniz olmayabilir." };
  await done("/web/duyurular");
  if (!id && data?.[0]) redirect(`/web/duyurular/${data[0].id}?kaydedildi=1`);
  return { ok: published ? "Kaydedildi ve yayında." : "Taslak olarak kaydedildi." };
}
export async function deletePost(f: FormData) {
  const supabase = await createClient();
  await supabase.from("posts").delete().eq("id", str(f, "id"));
  await done("/web/duyurular");
  redirect("/web/duyurular");
}

// ---- SSS
export async function saveFaq(_: S, f: FormData): Promise<S> {
  const supabase = await createClient();
  const id = str(f, "id"), question = str(f, "question"), answer = str(f, "answer");
  if (!question || !answer) return { error: "Soru ve cevap gerekli." };
  const row = { question, answer, published: f.get("published") === "on" };
  const { error } = id ? await supabase.from("faqs").update(row).eq("id", id) : await supabase.from("faqs").insert({ ...row, sort: Number(str(f, "sort")) || 99 });
  if (error) return { error: "Kaydedilemedi. Web sitesi yetkiniz olmayabilir." };
  await done("/web/sss");
  return { ok: "Kaydedildi." };
}
export async function deleteFaq(f: FormData) {
  const supabase = await createClient();
  await supabase.from("faqs").delete().eq("id", str(f, "id"));
  await done("/web/sss");
}
async function move(table: "faqs" | "gallery", f: FormData) {
  const supabase = await createClient();
  const { data } = await supabase.from(table).select("id, sort").order("sort").order("created_at");
  const list = data ?? [];
  const i = list.findIndex((x) => x.id === str(f, "id")); const j = i + (str(f, "dir") === "up" ? -1 : 1);
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((x, k) => supabase.from(table).update({ sort: k + 1 }).eq("id", x.id)));
}
export async function moveFaq(f: FormData) { await move("faqs", f); await done("/web/sss"); }

// ---- Galeri
export async function uploadGallery(_: S, f: FormData): Promise<S> {
  const supabase = await createClient();
  const files = f.getAll("files").filter((x): x is File => x instanceof File && x.size > 0);
  if (!files.length) return { error: "Görsel seçin." };
  const { count } = await supabase.from("gallery").select("id", { count: "exact", head: true });
  try {
    let k = (count ?? 0) + 1;
    for (const file of files) {
      const url = await upload(file, "gallery");
      const { error } = await supabase.from("gallery").insert({ url, alt: str(f, "alt") || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), sort: k++ });
      if (error) return { error: "Kaydedilemedi. Web sitesi yetkiniz olmayabilir." };
    }
  } catch (e) { return { error: (e as Error).message }; }
  await done("/web/galeri");
  return { ok: `${files.length} görsel eklendi.` };
}
export async function updateGallery(f: FormData) {
  const supabase = await createClient();
  await supabase.from("gallery").update({ alt: str(f, "alt"), published: f.get("published") === "on" }).eq("id", str(f, "id"));
  await done("/web/galeri");
}
export async function deleteGallery(f: FormData) {
  const supabase = await createClient();
  const url = str(f, "url");
  const key = url.split("/storage/v1/object/public/site/")[1];
  if (key) await supabase.storage.from("site").remove([key]);
  await supabase.from("gallery").delete().eq("id", str(f, "id"));
  await done("/web/galeri");
}
export async function moveGallery(f: FormData) { await move("gallery", f); await done("/web/galeri"); }

// ---- Fiyat kartları ve menü
export async function savePackageWeb(_: S, f: FormData): Promise<S> {
  const supabase = await createClient();
  const features = String(f.get("features") ?? "").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 8);
  const { data, error } = await supabase.from("packages").update({
    web_visible: f.get("web_visible") === "on", web_highlight: f.get("web_highlight") === "on",
    web_badge: str(f, "web_badge") || null, web_blurb: str(f, "web_blurb") || null, web_features: features,
  }).eq("code", str(f, "code")).select("code");
  if (error || !data?.length) return { error: "Kaydedilemedi. Paketleri yalnızca yönetici değiştirebilir." };
  await done("/web/paketler");
  return { ok: "Kaydedildi." };
}
export async function toggleProductWeb(f: FormData) {
  const supabase = await createClient();
  await supabase.from("products").update({ web_visible: f.get("v") === "1" }).eq("id", str(f, "id"));
  await done("/web/paketler");
}
export async function setEventWeb(f: FormData) {
  const supabase = await createClient();
  const id = str(f, "id");
  await supabase.from("events").update({ web_visible: f.get("web_visible") === "on", web_registration: f.get("web_registration") === "on" }).eq("id", id);
  await done(`/etkinlikler/${id}`, "/etkinlikler");
}
