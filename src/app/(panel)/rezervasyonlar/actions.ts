"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createBooking(_: unknown, formData: FormData) {
  const supabase = await createClient();
  const day = String(formData.get("day"));
  const hour = String(formData.get("hour"));
  const hours = Math.max(1, Math.min(6, Number(formData.get("hours") || 1)));
  const member_id = String(formData.get("member_id") || "") || null;
  const contact_name = String(formData.get("contact_name") || "").trim() || null;
  if (!member_id && !contact_name) return { error: "Üye seçin ya da iletişim adı yazın." };
  const starts = new Date(`${day}T${hour}:00+03:00`);
  const ends = new Date(starts.getTime() + hours * 3600e3);

  const { data: overlap } = await supabase.from("room_bookings").select("id")
    .in("status", ["booked", "arrived"]).lt("starts_at", ends.toISOString()).gt("ends_at", starts.toISOString());
  if (overlap?.length) return { error: "Bu saat aralığında oda dolu." };

  const { data: pkg } = await supabase.from("packages").select("price, member_price").eq("code", "rota_saat").single();
  let isMember = false;
  if (member_id) {
    const { data: m } = await supabase.from("member_overview").select("display_status").eq("id", member_id).single();
    isMember = !!m && ["Aktif", "Bitiyor", "Donduruldu"].includes(m.display_status);
  }
  const unit = Number(isMember ? pkg?.member_price ?? pkg?.price : pkg?.price) || 150;
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("room_bookings").insert({
    member_id, contact_name, starts_at: starts.toISOString(), ends_at: ends.toISOString(),
    price: unit * hours, pos_receipt_no: String(formData.get("pos") || "") || null, created_by: user?.id,
  });
  if (error) return { error: error.message };
  revalidatePath("/rezervasyonlar");
  return { ok: `Rezervasyon kaydedildi · ${unit * hours} ₺` };
}

export async function setBookingStatus(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("room_bookings").update({ status: String(formData.get("status")) }).eq("id", String(formData.get("id")));
  revalidatePath("/rezervasyonlar");
}
