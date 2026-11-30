"use client";
import { useActionState } from "react";
import { createEvent } from "./actions";
import { Alert, Button, Field, inputCls } from "@/components/ui";

export const KINDS: Record<string, string> = { soylesi: "Rehberlik söyleşisi", kitap: "Kitap sohbeti", meydan: "Bugün kaç saat? meydan okuması", atolye: "Atölye", deneme: "Deneme günü", diger: "Diğer" };
export function EventForm({ today }: { today: string }) {
  const [s, action, pending] = useActionState(createEvent, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
        <Field label="Başlık"><input name="title" required className={inputCls} placeholder="Örn. YKS son 6 ay stratejisi" /></Field>
        <Field label="Tür"><select name="kind" className={inputCls}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Tarih"><input name="day" type="date" required defaultValue={today} className={inputCls} /></Field>
        <Field label="Başlangıç"><input name="start" type="time" required defaultValue="19:00" className={inputCls} /></Field>
        <Field label="Bitiş"><input name="end" type="time" defaultValue="20:00" className={inputCls} /></Field>
        <Field label="Yer"><select name="location" className={inputCls}><option>Meydan</option><option>Odak Salonu</option><option>Çevrim içi</option><option>Dışarıda</option></select></Field>
        <Field label="Kontenjan"><input name="capacity" type="number" min={1} className={inputCls} placeholder="Sınırsız" /></Field>
      </div>
      <Field label="Açıklama"><textarea name="description" rows={2} className={inputCls + " py-2"} /></Field>
      {s?.error && <Alert tone="error">{s.error}</Alert>}
      <div><Button variant="primary" disabled={pending}>Etkinliği oluştur</Button></div>
    </form>
  );
}
