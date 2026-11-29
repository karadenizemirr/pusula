"use client";
import { useActionState } from "react";
import { assignLocker } from "./actions";
import { Button, Card, CardTitle, Field, inputCls } from "@/components/ui";

export function AssignForm({ free, members }: { free: string[]; members: { id: string; full_name: string; member_no: number }[] }) {
  const [state, action, pending] = useActionState(assignLocker, null);
  return (
    <form action={action}>
      <Card>
        <CardTitle>Dolap kirala · 300 ₺ / 30 gün</CardTitle>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
          <Field label="Dolap"><select name="code" className={inputCls}>{free.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Üye"><select name="member_id" className={inputCls} defaultValue=""><option value="" disabled>Seçin</option>{members.map((m) => <option key={m.id} value={m.id}>{m.full_name} · {m.member_no}</option>)}</select></Field>
          <Field label="Ödeme"><select name="payment" className={inputCls}><option value="card">Kredi kartı</option><option value="cash">Nakit</option><option value="transfer">Havale</option></select></Field>
          <Field label="POS fiş no"><input name="pos" className={inputCls} /></Field>
        </div>
        {state?.error && <p role="alert" className="rounded-lg bg-[#FDE7E4] px-3 py-2 text-sm text-[#9B2C1F]">{state.error}</p>}
        {state?.ok && <p role="status" className="rounded-lg bg-brand-tint px-3 py-2 text-sm text-brand-dark">{state.ok}</p>}
        <div><Button variant="primary" disabled={pending || !free.length}>{free.length ? "Kirala" : "Boş dolap yok"}</Button></div>
      </Card>
    </form>
  );
}
