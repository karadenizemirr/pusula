"use client";
import { useActionState } from "react";
import { createEvent } from "./actions";
import { Alert, Button, Field, inputCls } from "@/components/ui";

export const KINDS: Record<string, string> = { soylesi: "Rehberlik söyleşisi", kitap: "Kitap sohbeti", meydan: "Bugün kaç saat? meydan okuması", atolye: "Atölye", deneme: "Deneme günü", diger: "Diğer" };
type Ev = { id: string; title: string; kind: string; day: string; start: string; end: string; location: string; capacity: number | null; description: string | null };
export function EventForm({ today, e }: { today: string; e?: Ev }) {
  const [s, action, pending] = useActionState(createEvent, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      {e && <input type="hidden" name="id" value={e.id} />}
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
        <Field label="Başlık"><input name="title" required defaultValue={e?.title} className={inputCls} placeholder="Örn. YKS son 6 ay stratejisi" /></Field>
        <Field label="Tür"><select name="kind" defaultValue={e?.kind} className={inputCls}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Tarih"><input name="day" type="date" required defaultValue={e?.day ?? today} className={inputCls} /></Field>
        <Field label="Başlangıç"><input name="start" type="time" required defaultValue={e?.start ?? "19:00"} className={inputCls} /></Field>
        <Field label="Bitiş"><input name="end" type="time" defaultValue={e ? e.end : "20:00"} className={inputCls} /></Field>
        <Field label="Yer"><input name="location" list="ev-loc" defaultValue={e?.location ?? "Meydan"} className={inputCls} /><datalist id="ev-loc"><option value="Meydan" /><option value="Odak Salonu" /><option value="Rota odası" /><option value="Çevrim içi" /><option value="Dışarıda" /></datalist></Field>
        <Field label="Kontenjan"><input name="capacity" type="number" min={1} defaultValue={e?.capacity ?? ""} className={inputCls} placeholder="Sınırsız" /></Field>
      </div>
      <Field label="Açıklama"><textarea name="description" rows={3} defaultValue={e?.description ?? ""} className={inputCls + " py-2"} /></Field>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s && "ok" in s && s.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button variant="primary" disabled={pending}>{e ? "Değişiklikleri kaydet" : "Etkinliği oluştur"}</Button></div>
    </form>
  );
}
