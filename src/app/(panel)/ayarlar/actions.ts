"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveCapacity(_: unknown, formData: FormData) {
  const supabase = await createClient();
  const odak = Number(formData.get("odak")), meydan = Number(formData.get("meydan")), stop = Number(formData.get("stop"));
  if (!(odak > 0 && meydan >= 0 && stop >= 50 && stop <= 100)) return { error: "Değerleri kontrol edin." };
  const r1 = await supabase.from("settings").update({ value: { odak, meydan }, updated_at: new Date().toISOString() }).eq("key", "capacity").select();
  const r2 = await supabase.from("settings").update({ value: stop, updated_at: new Date().toISOString() }).eq("key", "single_entry_stop_pct").select();
  if (r1.error || r2.error || !r1.data?.length) return { error: "Kaydedilemedi. Bu ayarı yalnızca yönetici değiştirebilir." };
  revalidatePath("/", "layout");
  return { ok: "Kaydedildi." };
}

export async function addStaff(_: unknown, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_staff_by_email", {
    p_email: String(formData.get("email") || ""), p_name: String(formData.get("name") || ""), p_role: String(formData.get("role") || "staff"),
  });
  if (error) return { error: error.message };
  revalidatePath("/ayarlar");
  return { ok: "Personel eklendi." };
}

export async function updateStaff(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_staff", {
    p_id: String(formData.get("id")), p_role: String(formData.get("role")), p_active: formData.get("active") === "on",
  });
  if (error) throw new Error(error.message);
  revalidatePath("/ayarlar");
}
