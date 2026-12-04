"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";

const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const code = () => Array.from({ length: 6 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join("");

export async function staffReserve(_: unknown, f: FormData) {
  const supabase = await createClient();
  const phone = String(f.get("phone") ?? "").replace(/\D/g, "").slice(-10);
  const full_name = String(f.get("name") ?? "").trim();
  const seat_id = String(f.get("seat_id") ?? "");
  const member_id = String(f.get("member_id") ?? "") || null;
  if (!seat_id) return { error: "Masa seçin." };
  let name = full_name, ph = phone;
  if (member_id) {
    const { data: m } = await supabase.from("members").select("full_name, phone").eq("id", member_id).single();
    name = name || m?.full_name || ""; ph = ph || (m?.phone ?? "").replace(/\D/g, "").slice(-10);
  }
  if (name.length < 3) return { error: "Ad soyad yazın ya da üye seçin." };
  if (ph.length !== 10) return { error: "Telefon 10 hane olmalı (5xx…)." };
  const { data: { user } } = await supabase.auth.getUser();
  const c = code();
  const { error } = await supabase.from("seat_reservations").insert({
    code: c, seat_id, res_date: String(f.get("day")), arrive_at: String(f.get("time")), full_name: name, phone: ph, member_id, source: "panel", created_by: user?.id,
  });
  if (error) return { error: error.code === "23505" ? "Bu masa o gün dolu." : error.message };
  revalidatePath("/masalar");
  return { ok: `Ayrıldı · kod ${c}` };
}

export async function setSeatResStatus(f: FormData) {
  const supabase = await createClient();
  const status = String(f.get("status"));
  await supabase.from("seat_reservations").update({
    status, ...(status === "arrived" ? { arrived_at: new Date().toISOString() } : {}), ...(status === "cancelled" ? { cancelled_at: new Date().toISOString() } : {}),
  }).eq("id", String(f.get("id")));
  revalidatePath("/masalar");
}

export async function toggleSeat(f: FormData) {
  if (!(await isAdmin())) return;
  const supabase = await createClient();
  await supabase.from("seats").update({ active: f.get("active") === "1" }).eq("id", String(f.get("id")));
  revalidatePath("/masalar");
}

export async function saveResSettings(_: unknown, f: FormData) {
  if (!(await isAdmin())) return { error: "Yalnızca yönetici değiştirebilir." };
  const supabase = await createClient();
  const { data: cur } = await supabase.from("settings").select("value").eq("key", "reservations").maybeSingle();
  const n = (k: string, d: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Number(f.get(k) || d)));
  const value = {
    ...(cur?.value ?? {}),
    open: f.get("open") === "on",
    opens_on: String(f.get("opens_on") || "") || null,
    first: String(f.get("first") || "08:30"), last: String(f.get("last") || "22:30"),
    days: n("days", 7, 1, 30), grace_min: n("grace_min", 30, 10, 120), max_future: n("max_future", 3, 1, 10), step_min: 30,
  };
  const { data, error } = await supabase.from("settings").update({ value, updated_at: new Date().toISOString() }).eq("key", "reservations").select();
  if (error || !data?.length) return { error: "Kaydedilemedi." };
  revalidatePath("/masalar");
  return { ok: value.open ? "Kaydedildi · rezervasyon sitede açık" : "Kaydedildi · rezervasyon sitede kapalı" };
}
