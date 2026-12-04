import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";
import { Card, CardTitle, PageHeader, inputCls } from "@/components/ui";
import { addDays, date, maskPhone, todayISO } from "@/lib/format";
import type { PlanSeat } from "@/components/seat-plan";
import { setSeatResStatus } from "./actions";
import { Board, SettingsForm } from "./board";

export const dynamic = "force-dynamic";
const ST: Record<string, string> = { booked: "Bekleniyor", arrived: "Geldi", no_show: "Gelmedi", cancelled: "İptal" };
const nav = "inline-flex h-10 items-center rounded-xl border border-line bg-white px-3.5 text-[14px] font-semibold shadow-card hover:bg-soft";

export default async function Masalar({ searchParams }: { searchParams: Promise<{ gun?: string }> }) {
  const { gun } = await searchParams;
  const day = gun || todayISO();
  const supabase = await createClient();
  await supabase.rpc("seat_res_expire");
  const [{ data: seats }, { data: res }, { data: cfgRow }, admin] = await Promise.all([
    supabase.from("seats").select("id, code, zone, x, y, w, h, face, active").order("sort"),
    supabase.from("seat_reservations").select("id, code, seat_id, arrive_at, full_name, phone, status, source, member_id").eq("res_date", day).order("arrive_at"),
    supabase.from("settings").select("value").eq("key", "reservations").maybeSingle(),
    isAdmin(),
  ]);
  const cfg = { open: false, opens_on: null, first: "08:30", last: "22:30", days: 7, grace_min: 30, max_future: 3, ...(cfgRow?.value ?? {}) };
  const live = new Map((res ?? []).filter((r) => r.status === "booked" || r.status === "arrived").map((r) => [r.seat_id, r]));
  const code = new Map((seats ?? []).map((s) => [s.id, s.code]));
  const plan: PlanSeat[] = (seats ?? []).map((s) => {
    const r = live.get(s.id);
    return { ...s, x: +s.x, y: +s.y, w: +s.w, h: +s.h, status: r ? (r.status as "booked" | "arrived") : "free", who: r?.full_name, at: r?.arrive_at?.slice(0, 5) };
  });

  return (
    <>
      <PageHeader title="Masa rezervasyonu" sub={<>Gün boyu masa · geliş saatinden {cfg.grace_min} dk sonra boşa düşer · site: <b className={cfg.open ? "text-ok" : "text-bad"}>{cfg.open ? "açık" : "kapalı"}</b></>}
        actions={<>
          <Link className={nav} href={`/masalar?gun=${addDays(day, -1)}`}>← Önceki</Link>
          <form className="flex gap-2"><label className="sr-only" htmlFor="gun">Gün</label><input id="gun" type="date" name="gun" defaultValue={day} className={inputCls} /><button className={nav}>Git</button></form>
          <Link className={nav} href={`/masalar?gun=${addDays(day, 1)}`}>Sonraki →</Link>
        </>} />
      <Board seats={plan} day={day} first={cfg.first} last={cfg.last} admin={admin} />
      <Card>
        <CardTitle sub={date(day, { weekday: "long", day: "numeric", month: "long" })}>Günün rezervasyonları</CardTitle>
        {!res?.length && <p className="text-sm text-muted">Bu gün için rezervasyon yok.</p>}
        {res?.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-soft py-2.5 last:border-0">
            <div className="flex flex-col">
              <span className="font-semibold">{r.arrive_at.slice(0, 5)} · {code.get(r.seat_id)} · {r.full_name}{r.member_id ? " · üye" : ""}</span>
              <span className="text-[13px] text-subtle">{maskPhone(r.phone)} · kod {r.code} · {r.source === "web" ? "siteden" : "panelden"} · <b>{ST[r.status]}</b></span>
            </div>
            {r.status === "booked" && (
              <div className="flex gap-2">
                {(["arrived", "no_show", "cancelled"] as const).map((s) => (
                  <form key={s} action={setSeatResStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={s} />
                    <button className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold shadow-card hover:bg-soft">{ST[s]}</button></form>
                ))}
              </div>
            )}
          </div>
        ))}
      </Card>
      {admin && <SettingsForm cfg={cfg} />}
    </>
  );
}
