"use client";
import { useActionState } from "react";
import { addStaff, saveCapacity } from "./actions";
import { Button, Card, CardTitle, Field, inputCls } from "@/components/ui";

const Msg = ({ s }: { s: { error?: string; ok?: string } | null }) =>
  s?.error ? <p role="alert" className="rounded-lg bg-[#FDE7E4] px-3 py-2 text-sm text-[#9B2C1F]">{s.error}</p>
  : s?.ok ? <p role="status" className="rounded-lg bg-brand-tint px-3 py-2 text-sm text-brand-dark">{s.ok}</p> : null;

export function CapacityForm({ odak, meydan, stop, disabled }: { odak: number; meydan: number; stop: number; disabled: boolean }) {
  const [s, action, pending] = useActionState(saveCapacity, null);
  return (
    <form action={action}><Card>
      <CardTitle>Kapasite ve doluluk</CardTitle>
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
        <Field label="Odak Salonu masa"><input name="odak" type="number" defaultValue={odak} disabled={disabled} className={inputCls} /></Field>
        <Field label="Meydan masa"><input name="meydan" type="number" defaultValue={meydan} disabled={disabled} className={inputCls} /></Field>
        <Field label="Tek giriş satışını durdur (%)"><input name="stop" type="number" defaultValue={stop} disabled={disabled} className={inputCls} /></Field>
      </div>
      <Msg s={s} />
      {!disabled && <div><Button variant="primary" disabled={pending}>Kaydet</Button></div>}
    </Card></form>
  );
}

export function AddStaffForm() {
  const [s, action, pending] = useActionState(addStaff, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(170px,1fr))]">
        <Field label="E-posta"><input name="email" type="email" required className={inputCls} /></Field>
        <Field label="Ad soyad"><input name="name" required className={inputCls} /></Field>
        <Field label="Rol"><select name="role" className={inputCls}><option value="staff">Personel</option><option value="admin">Yönetici</option><option value="proctor">Gözetmen</option></select></Field>
      </div>
      <p className="text-[13px] text-muted">Hesabı önce Supabase › Authentication › Users bölümünde, kişinin kendi belirleyeceği şifreyle açın; sonra burada personel yapın.</p>
      <Msg s={s} />
      <div><Button disabled={pending}>Personel ekle</Button></div>
    </form>
  );
}
