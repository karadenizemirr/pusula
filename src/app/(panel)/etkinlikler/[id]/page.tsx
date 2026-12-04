import { notFound } from "next/navigation";
import { Check, MessageCircle, Trash, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button, Card, CardTitle, Empty, PageHeader, inputCls } from "@/components/ui";
import { MemberPicker } from "@/components/member-picker";
import { date, time } from "@/lib/format";
import { waLink } from "@/lib/ops";
import { cancelEvent, deleteEvent, register, removeRegistration, toggleAttend } from "../actions";
import { ConfirmButton } from "@/components/confirm-button";
import { todayISO } from "@/lib/format";
import { setEventWeb } from "../../web/actions";
import { EventForm, KINDS } from "../form";
import { MemberLink } from "@/components/quick";

export const dynamic = "force-dynamic";
const hm = (iso: string, k: "d" | "t") => { const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso)); const g = (t: string) => p.find((x) => x.type === t)?.value ?? ""; return k === "d" ? `${g("year")}-${g("month")}-${g("day")}` : `${g("hour")}:${g("minute")}`; };

export default async function Etkinlik({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: e } = await supabase.from("events").select("*, event_registrations(id, name, phone, attended, created_at, members(id, full_name, phone))").eq("id", id).maybeSingle();
  if (!e) notFound();
  const regs = ((e.event_registrations ?? []) as { id: string; name: string | null; phone: string | null; attended: boolean; members: { id: string; full_name: string; phone: string } | null }[]);
  const full = e.capacity && regs.length >= e.capacity;
  const msg = `Hatırlatma: "${e.title}" ${date(e.starts_at, { day: "numeric", month: "long", weekday: "long" })} saat ${time(e.starts_at)}'de Pusula ${e.location}'da. Görüşmek üzere!`;
  return (
    <>
      <PageHeader title={e.title} crumb={{ href: "/etkinlikler", label: "Etkinlikler" }} sub={`${KINDS[e.kind] ?? e.kind} · ${date(e.starts_at, { weekday: "long", day: "numeric", month: "long" })} ${time(e.starts_at)}${e.ends_at ? `–${time(e.ends_at)}` : ""} · ${e.location}`}
        actions={<><form action={cancelEvent}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="cancel" value={e.cancelled ? "0" : "1"} /><Button>{e.cancelled ? "Yeniden aç" : "İptal et"}</Button></form>
          <form action={deleteEvent}><input type="hidden" name="id" value={e.id} /><ConfirmButton message={`“${e.title}” ve ${regs.length} kayıt kalıcı olarak silinsin mi? Sadece duyurmak istemiyorsanız “İptal et” yeterli.`}>Sil</ConfirmButton></form></>} />
      <details className="group rounded-2xl border border-line bg-white shadow-card">
        <summary className="cursor-pointer list-none px-5 py-3.5 text-[14px] font-semibold text-brand">Etkinliği düzenle <span className="text-muted group-open:hidden">›</span></summary>
        <div className="border-t border-soft p-5"><EventForm today={todayISO()} e={{ id: e.id, title: e.title, kind: e.kind, location: e.location, capacity: e.capacity, description: e.description, day: hm(e.starts_at, "d"), start: hm(e.starts_at, "t"), end: e.ends_at ? hm(e.ends_at, "t") : "" }} /></div>
      </details>
      {e.description && <p className="max-w-3xl text-[14.5px] text-muted">{e.description}</p>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card pad={false}>
          <div className="p-5 pb-2"><CardTitle icon={Users} sub={`${regs.filter((r) => r.attended).length} katıldı`}>Kayıtlılar · {regs.length}{e.capacity ? ` / ${e.capacity}` : ""}</CardTitle></div>
          {regs.length ? regs.map((r) => { const n = r.members?.full_name ?? r.name ?? "—"; const ph = r.members?.phone ?? r.phone; return (
            <div key={r.id} className="flex flex-wrap items-center gap-3 border-b border-soft px-5 py-2.5 last:border-0">
              <span className="flex-1 text-[14.5px] font-semibold">{r.members ? <MemberLink id={r.members.id} className="hover:text-brand">{n}</MemberLink> : <>{n} <span className="text-[12px] font-normal text-subtle">misafir</span></>}</span>
              {ph && <a href={waLink(ph, msg)} target="_blank" rel="noreferrer" aria-label={`${n} hatırlat`} className="rounded-lg border border-line p-1.5 text-ok hover:bg-ok-tint"><MessageCircle size={15} /></a>}
              <form action={toggleAttend}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="event_id" value={e.id} /><input type="hidden" name="attended" value={r.attended ? "0" : "1"} />
                <button className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-semibold ${r.attended ? "bg-ok text-white" : "border border-line hover:bg-soft"}`}><Check size={14} aria-hidden="true" />{r.attended ? "Katıldı" : "Yoklama"}</button></form>
              <form action={removeRegistration}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="event_id" value={e.id} /><button aria-label="Kaydı sil" className="rounded-lg p-1.5 text-subtle hover:bg-bad-tint hover:text-bad"><Trash size={14} /></button></form>
            </div>); }) : <Empty icon={Users} title="Henüz kayıt yok" />}
        </Card>
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle sub="Kayıtlar bu listeye düşer">Web sitesi</CardTitle>
            <form action={setEventWeb} className="flex flex-col gap-2.5"><input type="hidden" name="id" value={e.id} />
              <label className="flex items-center gap-2.5 text-[14px]"><input type="checkbox" name="web_visible" defaultChecked={e.web_visible} className="size-4 accent-brand" />Sitede göster</label>
              <label className="flex items-center gap-2.5 text-[14px]"><input type="checkbox" name="web_registration" defaultChecked={e.web_registration} className="size-4 accent-brand" />Siteden kayıt al</label>
              <div><Button>Kaydet</Button></div></form>
          </Card>
          <Card>
            <CardTitle>Üye kaydet</CardTitle>
            {full ? <p className="text-[13.5px] font-semibold text-warn">Kontenjan doldu.</p> : (
              <form action={register} className="flex flex-col gap-3"><input type="hidden" name="event_id" value={e.id} /><MemberPicker name="member_id" label="Üye" /><div><Button variant="primary">Kaydet</Button></div></form>
            )}
          </Card>
          <Card>
            <CardTitle>Misafir kaydet</CardTitle>
            <form action={register} className="grid gap-2.5 sm:grid-cols-2"><input type="hidden" name="event_id" value={e.id} />
              <input name="name" required placeholder="Ad soyad" aria-label="Ad soyad" className={inputCls} /><input name="phone" placeholder="Telefon" aria-label="Telefon" className={inputCls} />
              <div><Button disabled={!!full}>Ekle</Button></div></form>
          </Card>
        </div>
      </div>
    </>
  );
}
