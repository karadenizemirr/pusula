"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { revalidateSite } from "@/lib/site";

type R = { ok: string } | { error: string };
const done = async () => { revalidatePath("/denemeler"); revalidatePath("/"); await revalidateSite(); };
const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));

export type ExamInput = {
  id?: string; publisher_id: string | null; title: string; exam_type: string; grades: string[];
  exam_date: string; start_time: string; duration_min: number; hall: string; fee: string; capacity: string;
  registration_open: boolean; published: boolean; status: string; note: string;
};

export async function saveExam(v: ExamInput): Promise<R> {
  if (!v.exam_date) return { error: "Tarih seçin." };
  if (!v.exam_type) return { error: "Sınav türünü seçin." };
  const fee = num(v.fee), capacity = num(v.capacity);
  if (fee != null && (isNaN(fee) || fee < 0)) return { error: "Ücret hatalı." };
  if (capacity != null && (isNaN(capacity) || capacity < 1)) return { error: "Kontenjan hatalı." };
  const supabase = await createClient();
  const row = {
    publisher_id: v.publisher_id || null, title: v.title.trim() || null, exam_type: v.exam_type, grades: v.grades,
    exam_date: v.exam_date, start_time: v.start_time || "10:00", duration_min: Math.max(15, Math.min(600, Math.round(v.duration_min) || 165)),
    hall: v.hall, fee, capacity: capacity == null ? null : Math.round(capacity), registration_open: v.registration_open, published: v.published,
    status: v.status, note: v.note.trim() || null,
  };
  const q = v.id ? supabase.from("exams").update(row).eq("id", v.id).select("id") : supabase.from("exams").insert(row).select("id");
  const { data, error } = await q;
  if (error || !data?.length) return { error: "Kaydedilemedi. Deneme takvimini yönetici ya da web yetkisi olan personel düzenleyebilir." };
  await done();
  return { ok: v.id ? "Deneme güncellendi." : "Deneme takvime eklendi." };
}

export async function deleteExam(id: string): Promise<R> {
  const supabase = await createClient();
  const { count } = await supabase.from("exam_registrations").select("id", { count: "exact", head: true }).eq("exam_id", id);
  if (count) {
    await supabase.from("exams").update({ status: "cancelled", registration_open: false }).eq("id", id);
    await done();
    return { ok: "Kaydı olan deneme silinmedi, iptal edildi olarak işaretlendi." };
  }
  const { data } = await supabase.from("exams").delete().eq("id", id).select("id");
  if (!data?.length) return { error: "Silinemedi." };
  await done();
  return { ok: "Deneme silindi." };
}

export async function toggleExam(id: string, field: "published" | "registration_open", on: boolean): Promise<R> {
  const supabase = await createClient();
  const { data } = await supabase.from("exams").update({ [field]: on }).eq("id", id).select("id");
  if (!data?.length) return { error: "Kaydedilemedi." };
  await done();
  return { ok: field === "published" ? (on ? "Sitede yayında." : "Siteden kaldırıldı.") : on ? "Kayıtlar açıldı." : "Kayıtlar kapatıldı." };
}

/* ───── Yayınlar ───── */
const MAX = 2 * 1024 * 1024;
export async function savePublisher(f: FormData): Promise<R> {
  const supabase = await createClient();
  const id = String(f.get("id") ?? "");
  const name = String(f.get("name") ?? "").trim();
  const website = String(f.get("website") ?? "").trim();
  if (name.length < 2) return { error: "Yayın adı gerekli." };
  const file = f.get("logo") as File | null;
  let logo_url: string | null | undefined = undefined;
  if (f.get("remove_logo") === "1") logo_url = null;
  if (file && file.size) {
    if (file.size > MAX) return { error: "Logo en fazla 2 MB olabilir." };
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)) return { error: "PNG, JPG, WebP ya da SVG yükleyin." };
    const ext = file.type === "image/svg+xml" ? "svg" : file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `yayinlar/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from("site").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (error) return { error: "Logo yüklenemedi. Web sitesi yetkiniz olduğundan emin olun." };
    logo_url = supabase.storage.from("site").getPublicUrl(path).data.publicUrl;
  }
  const row: Record<string, unknown> = { name, website: website ? (/^https?:\/\//.test(website) ? website : `https://${website}`) : null };
  if (logo_url !== undefined) row.logo_url = logo_url;
  const q = id ? supabase.from("publishers").update(row).eq("id", id).select("id") : supabase.from("publishers").insert(row).select("id");
  const { data, error } = await q;
  if (error?.code === "23505") return { error: "Bu isimde bir yayın zaten var." };
  if (error || !data?.length) return { error: "Kaydedilemedi. Yayınları yönetici ya da web yetkisi olan personel düzenleyebilir." };
  await done();
  return { ok: id ? "Yayın güncellendi." : "Yayın eklendi." };
}

export async function deletePublisher(id: string): Promise<R> {
  const supabase = await createClient();
  const { count } = await supabase.from("exams").select("id", { count: "exact", head: true }).eq("publisher_id", id);
  if (count) { await supabase.from("publishers").update({ active: false }).eq("id", id); await done(); return { ok: "Denemesi olan yayın silinmedi, listeden gizlendi." }; }
  const { data } = await supabase.from("publishers").delete().eq("id", id).select("id");
  if (!data?.length) return { error: "Silinemedi." };
  await done();
  return { ok: "Yayın silindi." };
}

/* ───── Kayıtlar ───── */
export type Reg = { id: string; full_name: string; phone: string; grade: string | null; source: string; attended: boolean; member_id: string | null; created_at: string };

export async function examRegistrations(examId: string): Promise<Reg[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("exam_registrations").select("id, full_name, phone, grade, source, attended, member_id, created_at").eq("exam_id", examId).order("created_at");
  return data ?? [];
}

export async function addRegistration(examId: string, name: string, phone: string, grade: string): Promise<R> {
  const p = phone.replace(/\D/g, "").slice(-10);
  if (name.trim().length < 3) return { error: "Ad soyad gerekli." };
  if (p.length !== 10) return { error: "Telefon 10 haneli olmalı." };
  const supabase = await createClient();
  const { error } = await supabase.from("exam_registrations").insert({ exam_id: examId, full_name: name.trim(), phone: p, grade: grade || null, source: "panel" });
  if (error?.code === "23505") return { error: "Bu telefonla zaten kayıt var." };
  if (error) return { error: "Kayıt eklenemedi." };
  await done();
  return { ok: "Kayıt eklendi." };
}

export async function setAttended(id: string, on: boolean): Promise<R> {
  const supabase = await createClient();
  const { data } = await supabase.from("exam_registrations").update({ attended: on }).eq("id", id).select("id");
  return data?.length ? { ok: "" } : { error: "Kaydedilemedi." };
}

export async function removeRegistration(id: string): Promise<R> {
  const supabase = await createClient();
  const { data } = await supabase.from("exam_registrations").delete().eq("id", id).select("id");
  if (!data?.length) return { error: "Silinemedi." };
  await done();
  return { ok: "Kayıt silindi." };
}
