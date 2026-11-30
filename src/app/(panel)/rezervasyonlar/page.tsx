import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader, inputCls } from "@/components/ui";
import { addDays, date, time, todayISO, tl } from "@/lib/format";
import { setBookingStatus } from "./actions";
import { BookingForm } from "./form";

export const dynamic = "force-dynamic";
const ST: Record<string, string> = { booked: "Bekleniyor", arrived: "Geldi", no_show: "Gelmedi", cancelled: "İptal" };

export default async function Rezervasyonlar({ searchParams }: { searchParams: Promise<{ gun?: string }> }) {
  const { gun } = await searchParams;
  const day = gun || todayISO();
  const supabase = await createClient();
  const from = new Date(`${day}T00:00:00+03:00`).toISOString();
  const to = new Date(`${addDays(day, 1)}T00:00:00+03:00`).toISOString();
  const [{ data: bookings }, { data: members }] = await Promise.all([
    supabase.from("room_bookings").select("id, starts_at, ends_at, price, status, contact_name, pos_receipt_no, members(full_name)").gte("starts_at", from).lt("starts_at", to).order("starts_at"),
    supabase.from("members").select("id, full_name, member_no").eq("is_candidate", false).order("full_name").limit(500),
  ]);
  const busy = new Set<number>();
  bookings?.filter((b) => b.status !== "cancelled").forEach((b) => {
    for (let t = new Date(b.starts_at).getTime(); t < new Date(b.ends_at).getTime(); t += 3600e3)
      busy.add(Number(new Intl.DateTimeFormat("en", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Istanbul" }).format(new Date(t))));
  });

  return (
    <>
      <PageHeader title="Rezervasyonlar" sub="Rota odası · 6 kişilik"
        actions={<>
          <Link className="inline-flex h-10 items-center rounded-xl border border-line bg-white px-3.5 text-[14px] font-semibold shadow-card hover:bg-soft" href={`/rezervasyonlar?gun=${addDays(day, -1)}`}>← Önceki gün</Link>
          <form className="flex gap-2"><label className="sr-only" htmlFor="gun">Gün</label><input id="gun" type="date" name="gun" defaultValue={day} className={inputCls} /><button className="rounded-xl border border-line bg-white px-3.5 text-[14px] font-semibold shadow-card hover:bg-soft">Git</button></form>
          <Link className="inline-flex h-10 items-center rounded-xl border border-line bg-white px-3.5 text-[14px] font-semibold shadow-card hover:bg-soft" href={`/rezervasyonlar?gun=${addDays(day, 1)}`}>Sonraki gün →</Link>
        </>} />
      <Card>
        <CardTitle>{date(day, { weekday: "long", day: "numeric", month: "long" })} · doluluk</CardTitle>
        <div className="grid gap-1.5 [grid-template-columns:repeat(15,minmax(0,1fr))]">
          {Array.from({ length: 15 }, (_, i) => i + 9).map((h) => (
            <div key={h} className="flex flex-col items-center gap-1">
              <div className={`h-9 w-full rounded-md ${busy.has(h) ? "bg-brand" : "bg-soft"}`} title={busy.has(h) ? "Dolu" : "Boş"} />
              <span className="text-[11.5px] text-muted">{h}</span>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        <BookingForm day={day} members={members ?? []} />
        <Card>
          <CardTitle>Günün rezervasyonları</CardTitle>
          {!bookings?.length && <p className="text-sm text-muted">Bu gün için rezervasyon yok.</p>}
          {bookings?.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-soft py-2.5 last:border-0">
              <div className="flex flex-col">
                <span className="font-semibold">{time(b.starts_at)}–{time(b.ends_at)} · {(b.members as unknown as { full_name: string } | null)?.full_name ?? b.contact_name}</span>
                <span className="text-[13px] text-subtle">{tl(b.price)}{b.pos_receipt_no ? ` · fiş ${b.pos_receipt_no}` : ""} · {ST[b.status]}</span>
              </div>
              {b.status === "booked" && (
                <div className="flex gap-2">
                  {(["arrived", "no_show", "cancelled"] as const).map((s) => (
                    <form key={s} action={setBookingStatus}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value={s} />
                      <button className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold shadow-card hover:bg-soft">{ST[s]}</button></form>
                  ))}
                </div>
              )}
            </div>
          ))}
        </Card>
      </div>
    </>
  );
}
