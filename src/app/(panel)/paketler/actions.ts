"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";
import { SYSTEM_PACKAGES as SYSTEM_CODES } from "@/lib/ops";

const KINDS = ["single_entry", "membership", "combo", "club", "locker", "room_hourly"];
const num = (f: FormData, k: string) => { const s = String(f.get(k) ?? "").replace(",", ".").trim(); return s === "" ? null : Number(s); };
const slug = (s: string) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);
const done = () => { revalidatePath("/paketler"); revalidatePath("/paket-sat"); revalidatePath("/web/paketler"); };

export async function savePackage(_: unknown, f: FormData) {
  if (!(await isAdmin())) return { error: "Paketleri yalnızca yönetici değiştirebilir." };
  const supabase = await createClient();
  const id = String(f.get("id") || "");
  const name = String(f.get("name") || "").trim();
  const kind = String(f.get("kind") || "");
  const price = num(f, "price");
  if (name.length < 2) return { error: "Paket adı gerekli." };
  if (!KINDS.includes(kind)) return { error: "Paket türü seçin." };
  if (price == null || price < 0) return { error: "Fiyat hatalı." };
  const member_price = num(f, "member_price");
  if (member_price != null && member_price < 0) return { error: "Üye fiyatı hatalı." };
  const row = {
    name, kind, price, member_price,
    duration_days: num(f, "duration_days"),
    freeze_days: num(f, "freeze_days") ?? 0,
    max_installments: Math.max(1, Math.min(12, num(f, "max_installments") ?? 1)),
    discountable: f.get("discountable") === "on",
    on_sale: f.get("on_sale") === "on",
  };
  if (id) {
    const { data, error } = await supabase.from("packages").update(row).eq("id", id).select("id");
    if (error || !data?.length) return { error: "Kaydedilemedi." };
    done(); return { ok: "Kaydedildi. Alınmış paketler eski fiyatla devam eder." };
  }
  let code = slug(String(f.get("code") || "") || name) || `paket_${Date.now()}`;
  const { data: clash } = await supabase.from("packages").select("id").eq("code", code).maybeSingle();
  if (clash) code = `${code}_${Math.floor(Math.random() * 900 + 100)}`;
  const { data: last } = await supabase.from("packages").select("sort").order("sort", { ascending: false }).limit(1).maybeSingle();
  const { error } = await supabase.from("packages").insert({ ...row, code, sort: (last?.sort ?? 0) + 1, web_visible: false });
  if (error) return { error: "Eklenemedi: " + error.message };
  done(); return { ok: "Paket eklendi. Sitede göstermek için Web sitesi › Fiyat ve menü'den açın." };
}

export async function deletePackage(f: FormData) {
  if (!(await isAdmin())) return;
  const supabase = await createClient();
  const id = String(f.get("id"));
  const { data: p } = await supabase.from("packages").select("code").eq("id", id).single();
  if (!p || SYSTEM_CODES.includes(p.code)) return;
  const { count } = await supabase.from("memberships").select("id", { count: "exact", head: true }).eq("package_id", id);
  if (count) await supabase.from("packages").update({ on_sale: false, web_visible: false }).eq("id", id);
  else await supabase.from("packages").delete().eq("id", id);
  done();
}

export async function movePackage(f: FormData) {
  if (!(await isAdmin())) return;
  const supabase = await createClient();
  const id = String(f.get("id")); const dir = Number(f.get("dir"));
  const { data } = await supabase.from("packages").select("id, sort").order("sort").order("created_at");
  if (!data) return;
  const i = data.findIndex((x) => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= data.length) return;
  [data[i], data[j]] = [data[j], data[i]];
  await Promise.all(data.map((x, k) => supabase.from("packages").update({ sort: k + 1 }).eq("id", x.id)));
  done();
}

/** Kartlardaki "Satışta" anahtarı */
export async function togglePackage(id: string, on: boolean) {
  if (!(await isAdmin())) return { error: "Paketleri yalnızca yönetici değiştirebilir." };
  const supabase = await createClient();
  const { data } = await supabase.from("packages").update({ on_sale: on }).eq("id", id).select("id");
  if (!data?.length) return { error: "Kaydedilemedi." };
  done(); return { ok: on ? "Paket satışa açıldı." : "Paket satıştan kaldırıldı." };
}

/** Pencereden silme: satışı olan paket silinmez, satıştan ve siteden kaldırılır */
export async function removePackage(id: string) {
  if (!(await isAdmin())) return { error: "Paketleri yalnızca yönetici silebilir." };
  const supabase = await createClient();
  const { data: p } = await supabase.from("packages").select("code").eq("id", id).single();
  if (!p) return { error: "Paket bulunamadı." };
  if (SYSTEM_CODES.includes(p.code)) return { error: "Sistem paketi silinemez." };
  const { count } = await supabase.from("memberships").select("id", { count: "exact", head: true }).eq("package_id", id);
  if (count) await supabase.from("packages").update({ on_sale: false, web_visible: false }).eq("id", id);
  else await supabase.from("packages").delete().eq("id", id);
  done(); return { ok: count ? "Satış geçmişi olduğu için silinmedi; satıştan ve siteden kaldırıldı." : "Paket silindi." };
}
