import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, MessageCircle, Trash, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button, Card, CardTitle, Empty, PageHeader, inputCls } from "@/components/ui";
import { MemberPicker } from "@/components/member-picker";
import { date, time } from "@/lib/format";
import { waLink } from "@/lib/ops";
import { cancelEvent, register, removeRegistration, toggleAttend } from "../actions";
import { setEventWeb } from "../../web/actions";
import { KINDS } from "../form";

export const dynamic = "force-dynamic";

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
        actions={<form action={cancelEvent}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="cancel" value={e.cancelled ? "0" : "1"} /><Button variant={e.cancelled ? "secondary" : "danger"}>{e.cancelled ? "Yeniden aç" : "Etkinliği iptal et"}</Button></form>} />
      {e.description && <p className="max-w-3xl text-[14.5px] text-muted">{e.description}</p>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card pad={false}>
          <div className="p-5 pb-2"><CardTitle icon={Users} sub={`${regs.filter((r) => r.attended).length} katıldı`}>Kayıtlılar · {regs.length}{e.capacity ? ` / ${e.capacity}` : ""}</CardTitle></div>
          {regs.length ? regs.map((r) => { const n = r.members?.full_name ?? r.name ?? "—"; const ph = r.members?.phone ?? r.phone; return (
            <div key={r.id} className="flex flex-wrap items-center gap-3 border-b border-soft px-5 py-2.5 last:border-0">
              <span className="flex-1 text-[14.5px] font-semibold">{r.members ? <Link href={`/uyeler/${r.members.id}`} className="hover:text-brand">{n}</Link> : <>{n} <span className="text-[12px] font-normal text-subtle">misafir</span></>}</span>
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
