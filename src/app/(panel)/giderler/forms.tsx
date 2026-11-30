"use client";
import { useActionState } from "react";
import { addExpense, addSupplier } from "./actions";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import { EXPENSE } from "@/lib/ops";

export function ExpenseForm({ suppliers, today }: { suppliers: { id: string; name: string }[]; today: string }) {
  const [s, action, pending] = useActionState(addExpense, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(170px,1fr))]">
        <Field label="Kategori"><select name="category" className={inputCls}>{Object.entries(EXPENSE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Açıklama"><input name="description" required className={inputCls} placeholder="Örn. Aralık kirası" /></Field>
        <Field label="Tutar (₺, KDV dahil)"><input name="amount" required inputMode="decimal" className={inputCls} /></Field>
        <Field label="Ödeme tarihi"><input name="paid_on" type="date" defaultValue={today} className={inputCls} /></Field>
        <Field label="Yöntem"><select name="method" className={inputCls}><option value="transfer">Havale</option><option value="cash">Nakit (kasadan)</option><option value="card">Kart</option></select></Field>
        <Field label="Tedarikçi"><select name="supplier_id" className={inputCls}><option value="">—</option>{suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Fatura / belge no"><input name="document_no" className={inputCls} /></Field>
      </div>
      <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="recurring" className="size-4 accent-brand" />Her ay tekrarlanan sabit gider (kira, maaş, internet…)</label>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button variant="primary" disabled={pending}>Gideri kaydet</Button></div>
    </form>
  );
}

export function SupplierForm() {
  const [s, action, pending] = useActionState(addSupplier, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(160px,1fr))]">
        <Field label="Ad"><input name="name" required className={inputCls} /></Field>
        <Field label="Ne sağlıyor"><input name="category" className={inputCls} placeholder="Kahve, kırtasiye…" /></Field>
        <Field label="Telefon"><input name="phone" inputMode="tel" className={inputCls} /></Field>
        <Field label="Not"><input name="note" className={inputCls} /></Field>
      </div>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button disabled={pending}>Tedarikçi ekle</Button></div>
    </form>
  );
}
