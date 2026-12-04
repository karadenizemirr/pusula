import Link from "next/link";
import { CalendarClock, Copy, LogIn, ShieldCheck, Timer, Trash, UserCog } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { currentStaff } from "@/lib/auth";
import { Avatar, Button, Card, CardTitle, Empty, PageHeader, Segmented, Stat, td, th } from "@/components/ui";
import { addDays, date, initials, time, todayISO } from "@/lib/format";
import { dayStart, monthRange, perms } from "@/lib/ops";
import { clockToggle, copyWeek, deleteShift } from "./actions";
import { PermissionsForm, ShiftForm } from "./forms";

export const dynamic = "force-dynamic";
const monday = (iso: string) => { const d = new Date(iso + "T12:00:00Z"); const wd = (d.getUTCDay() + 6) % 7; return addDays(iso, -wd); };
const hm = (m: number) => `${Math.floor(m / 60)} sa ${Math.round(m % 60)} dk`;

export default async function Personel({ searchParams }: { searchParams: Promise<{ hafta?: string }> }) {
  const today = todayISO();
  const { hafta } = await searchParams;
  const wk = monday(hafta ?? today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(wk, i));
  const supabase = await createClient();
  const me = await currentStaff();
  const admin = me?.role === "admin";
  const mr = monthRange(today.slice(0, 7));
  const [{ data: staffList }, { data: shifts }, { data: att }, { data: mine }, p] = await Promise.all([
    admin ? supabase.rpc("list_staff") : supabase.from("staff").select("id, full_name, role, active").eq("id", me?.id ?? ""),
    supabase.from("staff_shifts").select("id, staff_id, day, starts, ends, note").gte("day", wk).lte("day", days[6]).order("starts"),
    supabase.from("staff_attendance").select("id, staff_id, clock_in, clock_out").gte("clock_in", mr.from).order("clock_in", { ascending: false }),
    supabase.from("staff_attendance").select("id, clock_in").eq("staff_id", me?.id ?? "").is("clock_out", null).maybeSingle(),
    perms(supabase),
  ]);
  const staff = ((staffList ?? []) as { id: string; full_name: string; role: string; active: boolean }[]).filter((s) => s.active && s.role !== "proctor");
  const mins = (a: { clock_in: string; clock_out: string | null }) => ((a.clock_out ? new Date(a.clock_out) : new Date()).getTime() - new Date(a.clock_in).getTime()) / 6e4;
  const workedBy = new Map<string, number>(); for (const a of att ?? []) workedBy.set(a.staff_id, (workedBy.get(a.staff_id) ?? 0) + mins(a));
  const onNow = (att ?? []).filter((a) => !a.clock_out);
  const planned = (sid: string) => (shifts ?? []).filter((s) => s.staff_id === sid).reduce((a, s) => { const [h1, m1] = s.starts.split(":").map(Number); const [h2, m2] = s.ends.split(":").map(Number); return a + (h2 * 60 + m2 - h1 * 60 - m1); }, 0);
  const name = (id: string) => staff.find((s) => s.id === id)?.full_name ?? "—";

  return (
    <>
      <PageHeader title="Personel" sub="Mesai, vardiya planı ve yetkiler" actions={
        <form action={clockToggle}><Button variant={mine ? "dark" : "primary"} icon={LogIn}>{mine ? `Mesaiyi bitir (${time(mine.clock_in)}'den beri)` : "Mesaiye başla"}</Button></form>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Şu an mesaide" value={onNow.length} icon={Timer} tone="ok" sub={onNow.map((a) => name(a.staff_id)).join(", ") || "Kimse yok"} />
        <Stat label="Bu hafta planlanan" value={hm(staff.reduce((a, s) => a + planned(s.id), 0))} icon={CalendarClock} />
        <Stat label={`${mr.label} toplam mesai`} value={hm([...workedBy.values()].reduce((a, b) => a + b, 0))} icon={UserCog} tone="violet" />
      </div>

      <Card pad={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
          <CardTitle icon={CalendarClock} sub={`${date(wk, { day: "numeric", month: "long" })} – ${date(days[6], { day: "numeric", month: "long" })}`}>Vardiya planı</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Segmented active={wk} items={[{ key: addDays(wk, -7), label: "← Önceki", href: `/personel?hafta=${addDays(wk, -7)}` }, { key: monday(today), label: "Bu hafta", href: "/personel" }, { key: addDays(wk, 7), label: "Sonraki →", href: `/personel?hafta=${addDays(wk, 7)}` }]} />
            {admin && <form action={copyWeek}><input type="hidden" name="from" value={wk} /><Button icon={Copy} className="min-h-9">Geçen haftayı kopyala</Button></form>}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] table-fixed">
            <thead><tr className="group"><th className={th + " w-44"}>PERSONEL</th>{days.map((d) => <th key={d} className={th + (d === today ? " !text-brand" : "")}>{date(d, { weekday: "short", day: "numeric" })}</th>)}<th className={th + " w-24"}>TOPLAM</th></tr></thead>
            <tbody>{staff.map((s) => (
              <tr className="group" key={s.id}>
                <td className={td}><span className="flex items-center gap-2"><Avatar text={initials(s.full_name)} size={28} />{s.full_name}</span></td>
                {days.map((d) => (
                  <td key={d} className={td + " align-top" + (d === today ? " bg-brand-tint/30" : "")}>
                    <div className="flex flex-col gap-1">{(shifts ?? []).filter((x) => x.staff_id === s.id && x.day === d).map((x) => (
                      <div key={x.id} className="group flex items-center justify-between gap-1 rounded-lg bg-brand-tint px-2 py-1 text-[12px] font-semibold text-brand-dark">
                        <span className="tnum">{x.starts.slice(0, 5)}–{x.ends.slice(0, 5)}{x.note && <span className="block font-normal text-muted">{x.note}</span>}</span>
                        {admin && <form action={deleteShift}><input type="hidden" name="id" value={x.id} /><button aria-label="Vardiyayı sil" className="rounded p-0.5 opacity-0 hover:text-bad group-hover:opacity-100 focus:opacity-100"><Trash size={12} /></button></form>}
                      </div>))}</div>
                  </td>
                ))}
                <td className={td + " tnum text-[13px] font-semibold"}>{hm(planned(s.id))}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {admin && <div className="border-t border-line p-5"><ShiftForm staff={staff} days={days} /></div>}
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card pad={false}>
          <div className="p-5 pb-0"><CardTitle icon={Timer} sub={`${mr.label} · mesai giriş-çıkışları`}>Puantaj</CardTitle></div>
          {att?.length ? <div className="max-h-[420px] overflow-auto"><table className="w-full">
            <thead><tr className="group">{["PERSONEL", "TARİH", "GİRİŞ", "ÇIKIŞ", "SÜRE"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{att.map((a) => <tr className="group" key={a.id}><td className={td}>{name(a.staff_id)}</td><td className={td + " tnum"}>{date(a.clock_in, { day: "numeric", month: "short", weekday: "short" })}</td><td className={td + " tnum"}>{time(a.clock_in)}</td><td className={td + " tnum"}>{a.clock_out ? time(a.clock_out) : <span className="font-semibold text-ok">mesaide</span>}</td><td className={td + " tnum font-semibold"}>{hm(mins(a))}</td></tr>)}</tbody>
          </table></div> : <Empty icon={Timer} title="Bu ay mesai kaydı yok">Personel panele girince sağ üstteki &quot;Mesaiye başla&quot; ile giriş yapar.</Empty>}
          {admin && workedBy.size > 0 && <div className="flex flex-wrap gap-3 border-t border-line p-5 text-[13.5px]">{[...workedBy].map(([id, m]) => <span key={id} className="rounded-lg bg-soft px-2.5 py-1"><b>{name(id)}</b> · {hm(m)}</span>)}</div>}
        </Card>
        {admin ? (
          <Card><CardTitle icon={ShieldCheck} sub="Personel (yönetici olmayan) rolü için">Yetkiler</CardTitle><PermissionsForm value={p} />
            <p className="text-[13px] text-muted">Personel eklemek ve rol değiştirmek için <Link href="/ayarlar" className="font-semibold text-brand">Ayarlar › Personel</Link>. Kimin ne yaptığını <Link href="/islem-gecmisi" className="font-semibold text-brand">İşlem geçmişi</Link>&apos;nde görebilirsiniz.</p></Card>
        ) : <Card><CardTitle icon={ShieldCheck}>Yetkilerin</CardTitle><p className="text-[14px] text-muted">{Object.entries(p).filter(([, v]) => v).length} işlem yetkin var. Değişiklik için yöneticiye danış.</p></Card>}
      </div>
    </>
  );
}
