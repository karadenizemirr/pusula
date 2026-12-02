"use client";
import { useActionState } from "react";
import { addShift, savePermissions } from "./actions";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import { date } from "@/lib/format";

export function ShiftForm({ staff, days }: { staff: { id: string; full_name: string }[]; days: string[] }) {
  const [s, action, pending] = useActionState(addShift, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
        <Field label="Personel"><select name="staff_id" className={inputCls}>{staff.map((x) => <option key={x.id} value={x.id}>{x.full_name}</option>)}</select></Field>
        <Field label="Başlangıç"><input name="starts" type="time" defaultValue="08:30" className={inputCls} /></Field>
        <Field label="Bitiş"><input name="ends" type="time" defaultValue="16:30" className={inputCls} /></Field>
        <Field label="Not"><input name="note" className={inputCls} placeholder="Örn. bar" /></Field>
      </div>
      <fieldset className="flex flex-wrap gap-1.5"><legend className="mb-1.5 text-[13px] font-semibold">Günler</legend>
        {days.map((d) => <label key={d} className="flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line px-2.5 text-[13px] has-[:checked]:border-brand has-[:checked]:bg-brand-tint"><input type="checkbox" name="day" value={d} className="accent-brand" />{date(d, { weekday: "short", day: "numeric" })}</label>)}
      </fieldset>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button variant="primary" disabled={pending}>Vardiya ekle</Button></div>
    </form>
  );
}

const PERMS: [string, string][] = [["reports", "Raporları görebilir"], ["stock", "Stok girişi, sayım ve fire yapabilir"], ["expenses_add", "Gider kaydedebilir (listeyi göremez)"], ["discounts", "Paket satışında indirim uygulayabilir"], ["messages", "Toplu WhatsApp mesajı gönderebilir"], ["events", "Etkinlik oluşturup yönetebilir"], ["web", "Web sitesi içeriğini düzenleyebilir"]];
export function PermissionsForm({ value }: { value: Record<string, boolean> }) {
  const [s, action, pending] = useActionState(savePermissions, null);
  return (
    <form action={action} className="flex flex-col gap-2.5">
      {PERMS.map(([k, l]) => <label key={k} className="flex items-center gap-2.5 text-[14px]"><input type="checkbox" name={k} defaultChecked={!!value[k]} className="size-4 accent-brand" />{l}</label>)}
      <p className="text-[12.5px] text-subtle">Yönetici her şeyi yapabilir. İade, özel indirim, gider listesi, kâr-zarar ve işlem geçmişi her zaman yalnızca yöneticidedir.</p>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button disabled={pending}>Yetkileri kaydet</Button></div>
    </form>
  );
}
