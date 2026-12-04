"use client";
import { useActionState } from "react";
import { addExpense, addSupplier } from "./actions";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import { EXPENSE } from "@/lib/ops";

type Exp = { id: string; category: string; description: string; amount: number; paid_on: string; method: string; supplier_id: string | null; document_no: string | null; recurring: boolean };
export function ExpenseForm({ suppliers, today, e }: { suppliers: { id: string; name: string }[]; today: string; e?: Exp }) {
  const [s, action, pending] = useActionState(addExpense, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      {e && <input type="hidden" name="id" value={e.id} />}
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(170px,1fr))]">
        <Field label="Kategori"><select name="category" defaultValue={e?.category} className={inputCls}>{Object.entries(EXPENSE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Açıklama"><input name="description" required defaultValue={e?.description} className={inputCls} placeholder="Örn. Aralık kirası" /></Field>
        <Field label="Tutar (₺, KDV dahil)"><input name="amount" required inputMode="decimal" defaultValue={e?.amount} className={inputCls} /></Field>
        <Field label="Ödeme tarihi"><input name="paid_on" type="date" defaultValue={e?.paid_on ?? today} className={inputCls} /></Field>
        <Field label="Yöntem"><select name="method" defaultValue={e?.method} className={inputCls}><option value="transfer">Havale</option><option value="cash">Nakit (kasadan)</option><option value="card">Kart</option></select></Field>
        <Field label="Tedarikçi"><select name="supplier_id" defaultValue={e?.supplier_id ?? ""} className={inputCls}><option value="">—</option>{suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Fatura / belge no"><input name="document_no" defaultValue={e?.document_no ?? ""} className={inputCls} /></Field>
      </div>
      <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="recurring" defaultChecked={e?.recurring} className="size-4 accent-brand" />Her ay tekrarlanan sabit gider (kira, maaş, internet…)</label>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button variant="primary" disabled={pending}>{e ? "Değişikliği kaydet" : "Gideri kaydet"}</Button></div>
    </form>
  );
}

type Sup = { id: string; name: string; category: string | null; phone: string | null; note: string | null };
export function SupplierForm({ x }: { x?: Sup }) {
  const [s, action, pending] = useActionState(addSupplier, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      {x && <input type="hidden" name="id" value={x.id} />}
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
        <Field label="Ad"><input name="name" required defaultValue={x?.name} className={inputCls} /></Field>
        <Field label="Ne sağlıyor"><input name="category" defaultValue={x?.category ?? ""} className={inputCls} placeholder="Kahve, kırtasiye…" /></Field>
        <Field label="Telefon"><input name="phone" inputMode="tel" defaultValue={x?.phone ?? ""} className={inputCls} /></Field>
        <Field label="Not"><input name="note" defaultValue={x?.note ?? ""} className={inputCls} /></Field>
      </div>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button disabled={pending}>{x ? "Kaydet" : "Tedarikçi ekle"}</Button></div>
    </form>
  );
}
