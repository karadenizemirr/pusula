import { notFound } from "next/navigation";
import { Shell } from "@/components/sidebar";
import { PageHeader } from "@/components/ui";
import { RoomsBoard, type Booking, type Room } from "@/app/(panel)/rezervasyonlar/board";

export default async function OnizlemeOdalar() {
  if (process.env.PANEL_PREVIEW !== "1" || process.env.NODE_ENV === "production") notFound();
  async function clock() { "use server"; }
  const day = new Date().toISOString().slice(0, 10);
  const F = ["Kapalı ve sessiz", "2 kişilik masa", "Yazı tahtası"];
  const rooms: Room[] = [
    { code: "K1", name: "Kapsül 1", kind: "kapsul", capacity: 2, area: 15, price: 120, member_price: 80, features: F },
    { code: "K2", name: "Kapsül 2", kind: "kapsul", capacity: 2, area: 15, price: 120, member_price: 80, features: F },
    { code: "K3", name: "Kapsül 3", kind: "kapsul", capacity: 2, area: 15, price: 120, member_price: 80, features: F },
    { code: "R1", name: "Rota 1", kind: "rota", capacity: 6, area: 13.6, price: 150, member_price: 100, features: [] },
    { code: "R2", name: "Rota 2", kind: "rota", capacity: 6, area: 13.6, price: 150, member_price: 100, features: [] },
  ];
  const B = (id: string, room: string, from: number, to: number, name: string, o: Partial<Booking> = {}): Booking => ({ id, room_code: room, from, to, starts_at: "", ends_at: "", price: (to - from) * 80, status: "booked", name, phone: "5551112233", guests: 1, source: "panel", code: "A1B2C3", note: null, paid: false, payment: null, pos: null, member: true, ...o });
  const bookings = [
    B("1", "K1", 9, 12, "Elif Yıldız", { status: "arrived", paid: true, payment: "card", pos: "0412" }),
    B("2", "K1", 14, 18, "Mert Kaya", { source: "web", member: false, price: 480 }),
    B("3", "K2", 10, 13, "Zeynep Ak · 2 kişi", { guests: 2, paid: true, payment: "cash", status: "arrived" }),
    B("4", "K2", 19, 22, "Burak Demir"),
    B("5", "K3", 16, 19, "Ayşe Çelik", { source: "web" }),
    B("6", "R1", 15, 17, "Proje grubu (5)", { guests: 5, price: 300, member: false }),
    B("7", "R2", 11, 12, "Can Arslan", { status: "no_show", price: 150 }),
  ];
  return (
    <Shell name="Emirhan Karadeniz" role="admin" onShift="08.24" clockAction={clock} occ={{ inside: 31, total: 72, pct: 43, odak: 24, meydan: 7, capOdak: 48, capMeydan: 24 }}>
      <PageHeader title="Odalar" sub="3 Kapsül (1–2 kişi) ve 2 Rota odası (6 kişi) · saatlik kiralama, ödeme kasada" />
      <RoomsBoard day={day} today={day} nowHour={13} rooms={rooms} bookings={bookings} members={[{ id: "m1", full_name: "Elif Yıldız", member_no: 12, phone: "5551112233" }]} />
    </Shell>
  );
}
