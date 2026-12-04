"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createEvent(_: unknown, f: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const day = String(f.get("day")), st = String(f.get("start")), en = String(f.get("end") || "");
  const title = String(f.get("title") || "").trim();
  if (!title || !day || !st) return { error: "Başlık, tarih ve saat gerekli." };
  const id = String(f.get("id") || "");
  const row = {
    title, kind: String(f.get("kind")), location: String(f.get("location")), description: String(f.get("description") || "") || null,
    capacity: Number(f.get("capacity")) || null, starts_at: new Date(`${day}T${st}:00+03:00`).toISOString(), ends_at: en ? new Date(`${day}T${en}:00+03:00`).toISOString() : null,
  };
  if (id) {
    const { data: u, error: ue } = await supabase.from("events").update(row).eq("id", id).select("id");
    if (ue || !u?.length) return { error: "Kaydedilemedi. Etkinlik yetkiniz olmayabilir." };
    revalidatePath("/etkinlikler"); revalidatePath(`/etkinlikler/${id}`);
    return { ok: "Etkinlik güncellendi." };
  }
  const { data, error } = await supabase.from("events").insert({ ...row, created_by: user?.id }).select("id").single();
  if (error) return { error: "Kaydedilemedi. Etkinlik yetkiniz olmayabilir." };
  revalidatePath("/etkinlikler");
  redirect(`/etkinlikler/${data.id}`);
}

export async function register(f: FormData) {
  const supabase = await createClient();
  const event_id = String(f.get("event_id"));
  const member_id = String(f.get("member_id") || "") || null;
  const name = String(f.get("name") || "").trim() || null;
  if (member_id || name) await supabase.from("event_registrations").insert({ event_id, member_id, name, phone: String(f.get("phone") || "").replace(/\D/g, "") || null });
  revalidatePath(`/etkinlikler/${event_id}`);
}

export async function toggleAttend(f: FormData) {
  const supabase = await createClient();
  const event_id = String(f.get("event_id"));
  await supabase.from("event_registrations").update({ attended: f.get("attended") === "1" }).eq("id", String(f.get("id")));
  revalidatePath(`/etkinlikler/${event_id}`);
}

export async function removeRegistration(f: FormData) {
  const supabase = await createClient();
  await supabase.from("event_registrations").delete().eq("id", String(f.get("id")));
  revalidatePath(`/etkinlikler/${String(f.get("event_id"))}`);
}

export async function cancelEvent(f: FormData) {
  const supabase = await createClient();
  await supabase.from("events").update({ cancelled: f.get("cancel") === "1" }).eq("id", String(f.get("id")));
  revalidatePath("/etkinlikler"); revalidatePath(`/etkinlikler/${String(f.get("id"))}`);
}

export async function deleteEvent(f: FormData) {
  const supabase = await createClient();
  await supabase.from("events").delete().eq("id", String(f.get("id")));
  revalidatePath("/etkinlikler");
  redirect("/etkinlikler");
}
