"use client";
import { useActionState, useState } from "react";
import { SeatPlan, type PlanSeat } from "@/components/seat-plan";
import { MemberPicker } from "@/components/member-picker";
import { Button, Card, CardTitle, Field, inputCls } from "@/components/ui";
import { saveResSettings, staffReserve, toggleSeat } from "./actions";

const slots = (a: string, b: string) => { const o: string[] = []; const t = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3, 5); for (let m = t(a); m <= t(b); m += 30) o.push(`${String(m / 60 | 0).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`); return o; };

export function Board({ seats, day, first, last, admin }: { seats: PlanSeat[]; day: string; first: string; last: string; admin: boolean }) {
  const [sel, setSel] = useState<string | null>(null);
  const [state, action, pending] = useActionState(staffReserve, null);
  const s = seats.find((x) => x.id === sel);
  const free = seats.filter((x) => x.active && x.status === "free").length;
  return (
    <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(360px,1fr))]">
      <Card>
        <CardTitle sub={`${free} boş · ${seats.filter((x) => x.status === "booked").length} bekleniyor · ${seats.filter((x) => x.status === "arrived").length} geldi`}>Salon</CardTitle>
        <div className="flex flex-wrap gap-3 text-[12.5px] text-muted">
          {[["bg-white border border-brand", "Boş"], ["bg-[#FFE79A]", "Bekleniyor"], ["bg-[#CFEFE0]", "Geldi"], ["bg-[#EEECE7]", "Kapalı"]].map(([c, t]) => <span key={t} className="flex items-center gap-1.5"><span className={`size-3 rounded ${c}`} />{t}</span>)}
        </div>
        <SeatPlan seats={seats} sel={sel} onPick={(id) => setSel(id === sel ? null : id)} />
      </Card>
      <div className="flex flex-col gap-4">
        <form action={action}>
          <Card>
            <CardTitle sub="Telefonla arayan ya da kasada isteyen için">Masa ayır</CardTitle>
            {!s ? <p className="text-[14px] text-muted">Plandan bir masa seçin.</p> : (
              <>
                <div className="flex items-center justify-between rounded-xl bg-soft px-3.5 py-2.5">
                  <span className="text-[15px] font-semibold">{s.code}{s.who ? ` · ${s.who}` : ""}</span>
                  {admin && (
                    <button formAction={toggleSeat} name="active" value={s.active ? "0" : "1"} className="text-[13px] font-semibold text-muted underline-offset-4 hover:underline">{s.active ? "Masayı kapat" : "Masayı aç"}</button>
                  )}
                  <input type="hidden" name="id" value={s.id} />
                </div>
                {s.active && s.status === "free" ? (
                  <>
                    <input type="hidden" name="seat_id" value={s.id} /><input type="hidden" name="day" value={day} />
                    <MemberPicker name="member_id" label="Üye (varsa)" />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Field label="Ad soyad (üye değilse)"><input name="name" className={inputCls} /></Field>
                      <Field label="Telefon"><input name="phone" type="tel" className={inputCls} placeholder="05xx…" /></Field>
                    </div>
                    <Field label="Geliş saati"><select name="time" className={inputCls} defaultValue={first}>{slots(first, last).map((t) => <option key={t}>{t}</option>)}</select></Field>
                    <div><Button variant="primary" disabled={pending}>Ayır</Button></div>
                  </>
                ) : <p className="text-[14px] text-muted">{!s.active ? "Bu masa rezervasyona kapalı." : "Bu masa bu gün dolu."}</p>}
              </>
            )}
            {state?.error && <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{state.error}</p>}
            {state?.ok && <p role="status" className="rounded-xl bg-ok-tint px-3.5 py-2.5 text-[13px] font-medium text-ok">{state.ok}</p>}
          </Card>
        </form>
      </div>
    </div>
  );
}

type Cfg = { open: boolean; opens_on: string | null; first: string; last: string; days: number; grace_min: number; max_future: number };
export function SettingsForm({ cfg }: { cfg: Cfg }) {
  const [state, action, pending] = useActionState(saveResSettings, null);
  return (
    <form action={action}>
      <Card>
        <CardTitle sub="Sitedeki /rezervasyon sayfası">Rezervasyon ayarları</CardTitle>
        <label className="flex items-center gap-2.5 text-[14px] font-semibold"><input type="checkbox" name="open" defaultChecked={cfg.open} className="size-[18px] accent-brand" />Sitede rezervasyon açık</label>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(130px,1fr))]">
          <Field label="İlk rezervasyon günü" hint="Boşsa bugünden"><input type="date" name="opens_on" defaultValue={cfg.opens_on ?? ""} className={inputCls} /></Field>
          <Field label="İlk geliş saati"><input type="time" step={1800} name="first" defaultValue={cfg.first} className={inputCls} /></Field>
          <Field label="Son geliş saati"><input type="time" step={1800} name="last" defaultValue={cfg.last} className={inputCls} /></Field>
          <Field label="Kaç gün ileri"><input type="number" name="days" min={1} max={30} defaultValue={cfg.days} className={inputCls} /></Field>
          <Field label="Bekleme (dk)" hint="Sonra boşa düşer"><input type="number" name="grace_min" min={10} max={120} defaultValue={cfg.grace_min} className={inputCls} /></Field>
          <Field label="Kişi başı ileri tarihli"><input type="number" name="max_future" min={1} max={10} defaultValue={cfg.max_future} className={inputCls} /></Field>
        </div>
        {state?.error && <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{state.error}</p>}
        {state?.ok && <p role="status" className="rounded-xl bg-ok-tint px-3.5 py-2.5 text-[13px] font-medium text-ok">{state.ok}</p>}
        <div><Button variant="primary" disabled={pending}>Kaydet</Button></div>
      </Card>
    </form>
  );
}
