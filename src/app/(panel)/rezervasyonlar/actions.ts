"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type R = { ok: string } | { error: string };
const done = () => { revalidatePath("/rezervasyonlar"); revalidatePath("/"); };
const msg = (e: { message: string } | null, fb: string) => (e?.message && !/^(new row|permission|JWT)/i.test(e.message) ? e.message : fb);

export type BookInput = { room: string; day: string; hour: number; hours: number; member_id: string | null; name: string; phone: string; guests: number; note: string };

export async function bookRoom(v: BookInput): Promise<R> {
  const supabase = await createClient();
  const start = new Date(`${v.day}T${String(v.hour).padStart(2, "0")}:00:00+03:00`);
  const { data, error } = await supabase.rpc("book_room", {
    p_room: v.room, p_start: start.toISOString(), p_hours: v.hours, p_member: v.member_id, p_name: v.name, p_phone: v.phone,
    p_guests: v.guests, p_note: v.note || null,
  });
  if (error) return { error: msg(error, "Rezervasyon kaydedilemedi.") };
  done();
  const d = data as { price: number; code: string };
  return { ok: `Rezervasyon kaydedildi · ${Number(d.price).toLocaleString("tr-TR")} ₺ · kod ${d.code}` };
}

export async function payBooking(id: string, method: "cash" | "card" | "transfer", pos: string): Promise<R> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("pay_room_booking", { p_id: id, p_method: method, p_pos: pos || null });
  if (error) return { error: msg(error, "Ödeme kaydedilemedi.") };
  done();
  return { ok: "Ödeme alındı, kasaya işlendi." };
}

export async function setBookingStatus(id: string, status: "arrived" | "no_show" | "cancelled" | "booked"): Promise<R> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("room_bookings").update({ status }).eq("id", id).select("id");
  if (error?.code === "23P01") return { error: "Bu saatte oda başka bir rezervasyonla dolu." };
  if (error || !data?.length) return { error: "Durum değiştirilemedi." };
  done();
  return { ok: { arrived: "Geldi olarak işaretlendi.", no_show: "Gelmedi olarak işaretlendi.", cancelled: "Rezervasyon iptal edildi.", booked: "Rezervasyon geri alındı." }[status] };
}
