import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { addDays, todayISO } from "@/lib/format";
import { RoomsBoard, type Booking, type MemberLite, type Room } from "./board";

export const dynamic = "force-dynamic";
const hourTR = (iso: string) => Number(new Intl.DateTimeFormat("en", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Istanbul" }).format(new Date(iso)));

export default async function Rezervasyonlar({ searchParams }: { searchParams: Promise<{ gun?: string }> }) {
  const { gun } = await searchParams;
  const today = todayISO();
  const day = gun && /^\d{4}-\d{2}-\d{2}$/.test(gun) ? gun : today;
  const supabase = await createClient();
  const from = new Date(`${day}T00:00:00+03:00`).toISOString();
  const to = new Date(`${addDays(day, 1)}T00:00:00+03:00`).toISOString();
  const [{ data: rs }, { data: bs }, { data: ms }] = await Promise.all([
    supabase.from("rooms").select("code, name, kind, capacity, area_m2, features, packages(price, member_price)").eq("active", true).order("sort"),
    supabase.from("room_bookings").select("id, room_code, starts_at, ends_at, price, status, contact_name, phone, guests, source, code, note, payment, paid_at, pos_receipt_no, member_id, members(full_name)").gte("starts_at", from).lt("starts_at", to).order("starts_at"),
    supabase.from("members").select("id, full_name, member_no, phone").eq("is_candidate", false).order("full_name").limit(1000),
  ]);
  const rooms: Room[] = (rs ?? []).map((r) => { const p = r.packages as unknown as { price: number; member_price: number | null } | null; return { code: r.code, name: r.name, kind: r.kind as Room["kind"], capacity: r.capacity, area: r.area_m2 == null ? null : Number(r.area_m2), features: r.features ?? [], price: Number(p?.price ?? 0), member_price: p?.member_price == null ? null : Number(p.member_price) }; });
  const bookings: Booking[] = (bs ?? []).map((b) => {
    const f = hourTR(b.starts_at); const len = Math.ceil((new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime()) / 3600e3);
    return { id: b.id, room_code: b.room_code, from: f, to: f + len, starts_at: b.starts_at, ends_at: b.ends_at, price: Number(b.price), status: b.status as Booking["status"],
      name: (b.members as unknown as { full_name: string } | null)?.full_name ?? b.contact_name ?? "İsimsiz", phone: b.phone, guests: b.guests, source: b.source as Booking["source"],
      code: b.code, note: b.note, paid: !!b.paid_at, payment: b.payment, pos: b.pos_receipt_no, member: !!b.member_id };
  });
  const nowHour = hourTR(new Date().toISOString());
  return (
    <>
      <PageHeader title="Odalar" sub="3 Kapsül (1–2 kişi) ve 2 Rota odası (6 kişi) · saatlik kiralama, ödeme kasada" />
      <RoomsBoard day={day} today={today} nowHour={nowHour} rooms={rooms} bookings={bookings} members={(ms ?? []) as MemberLite[]} />
    </>
  );
}
