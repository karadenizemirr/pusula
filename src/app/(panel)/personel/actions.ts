"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function clockToggle() {
  const supabase = await createClient();
  await supabase.rpc("clock_toggle");
  revalidatePath("/", "layout");
}

export async function addShift(_: unknown, f: FormData) {
  const supabase = await createClient();
  const days = f.getAll("day").map(String);
  if (!days.length) return { error: "En az bir gün seçin." };
  const rows = days.map((day) => ({ staff_id: String(f.get("staff_id")), day, starts: String(f.get("starts")), ends: String(f.get("ends")), note: String(f.get("note") || "") || null }));
  const { error } = await supabase.from("staff_shifts").upsert(rows, { onConflict: "staff_id,day,starts" });
  if (error) return { error: "Kaydedilemedi. Vardiyayı yalnızca yönetici planlayabilir." };
  revalidatePath("/personel");
  return { ok: `${rows.length} vardiya eklendi.` };
}

export async function deleteShift(f: FormData) {
  const supabase = await createClient();
  await supabase.from("staff_shifts").delete().eq("id", String(f.get("id")));
  revalidatePath("/personel");
}

export async function copyWeek(f: FormData) {
  const supabase = await createClient();
  const from = String(f.get("from")); // pazartesi
  const add = (d: string, n: number) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const { data } = await supabase.from("staff_shifts").select("staff_id, day, starts, ends, note").gte("day", add(from, -7)).lt("day", from);
  if (data?.length) await supabase.from("staff_shifts").upsert(data.map((s) => ({ ...s, day: add(s.day, 7) })), { onConflict: "staff_id,day,starts" });
  revalidatePath("/personel");
}

export async function savePermissions(_: unknown, f: FormData) {
  const supabase = await createClient();
  const keys = ["reports", "stock", "expenses_add", "discounts", "messages", "events", "web"];
  const value = Object.fromEntries(keys.map((k) => [k, f.get(k) === "on"]));
  const { data, error } = await supabase.from("settings").update({ value, updated_at: new Date().toISOString() }).eq("key", "staff_permissions").select();
  if (error || !data?.length) return { error: "Yalnızca yönetici değiştirebilir." };
  revalidatePath("/personel");
  return { ok: "Yetkiler kaydedildi." };
}
