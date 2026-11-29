"use client";
import { useActionState } from "react";
import { createBooking } from "./actions";
import { Button, Card, CardTitle, Field, inputCls } from "@/components/ui";

export function BookingForm({ day, members }: { day: string; members: { id: string; full_name: string; member_no: number }[] }) {
  const [state, action, pending] = useActionState(createBooking, null);
  return (
    <form action={action}>
      <Card>
        <CardTitle>Yeni rezervasyon</CardTitle>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
          <Field label="Gün"><input type="date" name="day" defaultValue={day} className={inputCls} /></Field>
          <Field label="Başlangıç">
            <select name="hour" className={inputCls} defaultValue="14">{Array.from({ length: 15 }, (_, i) => String(i + 9).padStart(2, "0")).map((h) => <option key={h} value={h}>{h}.00</option>)}</select>
          </Field>
          <Field label="Süre"><select name="hours" className={inputCls}>{[1, 2, 3, 4].map((h) => <option key={h} value={h}>{h} saat</option>)}</select></Field>
          <Field label="Üye"><select name="member_id" className={inputCls} defaultValue=""><option value="">Üye değil</option>{members.map((m) => <option key={m.id} value={m.id}>{m.full_name} · {m.member_no}</option>)}</select></Field>
          <Field label="Üye değilse ad, telefon"><input name="contact_name" className={inputCls} placeholder="Örn. Ali Kaya 0532…" /></Field>
          <Field label="POS fiş no"><input name="pos" className={inputCls} /></Field>
        </div>
        <p className="text-[13.5px] text-muted">Fiyat otomatik: aktif üyeye saati 100 ₺, diğerlerine 150 ₺.</p>
        {state?.error && <p role="alert" className="rounded-lg bg-[#FDE7E4] px-3 py-2 text-sm text-[#9B2C1F]">{state.error}</p>}
        {state?.ok && <p role="status" className="rounded-lg bg-brand-tint px-3 py-2 text-sm text-brand-dark">{state.ok}</p>}
        <div><Button variant="primary" disabled={pending}>Kaydet</Button></div>
      </Card>
    </form>
  );
}
