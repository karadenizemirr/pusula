"use client";
import { useActionState, useState } from "react";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import { PACKAGE_KINDS } from "@/lib/ops";
import { savePackage } from "./actions";

export type Pkg = { id: string; code: string; name: string; kind: string; price: number; member_price: number | null; duration_days: number | null; freeze_days: number; discountable: boolean; max_installments: number; on_sale: boolean };

export function PackageForm({ p, onDone }: { p?: Pkg; onDone?: () => void }) {
  const [s, action, pending] = useActionState(async (prev: unknown, f: FormData) => { const r = await savePackage(prev, f); if (r?.ok && !p) onDone?.(); return r; }, null);
  const [kind, setKind] = useState(p?.kind ?? "membership");
  const timed = !["single_entry", "room_hourly"].includes(kind) || p?.duration_days;
  return (
    <form action={action} className="flex flex-col gap-3">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
        <Field label="Paket adı"><input name="name" required defaultValue={p?.name} className={inputCls} /></Field>
        <Field label="Tür"><select name="kind" value={kind} onChange={(e) => setKind(e.target.value)} className={inputCls}>{Object.entries(PACKAGE_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Fiyat (₺)"><input name="price" required inputMode="decimal" defaultValue={p?.price} className={inputCls} /></Field>
        <Field label="Üye fiyatı (₺)" hint="Boşsa herkese aynı"><input name="member_price" inputMode="decimal" defaultValue={p?.member_price ?? ""} className={inputCls} /></Field>
        <Field label="Süre (gün)" hint={timed ? "Örn. 30, 60, 365" : "Tek giriş için boş bırakın"}><input name="duration_days" inputMode="numeric" defaultValue={p?.duration_days ?? ""} className={inputCls} /></Field>
        <Field label="Dondurma hakkı (gün)"><input name="freeze_days" inputMode="numeric" defaultValue={p?.freeze_days ?? 0} className={inputCls} /></Field>
        <Field label="En fazla taksit"><input name="max_installments" inputMode="numeric" defaultValue={p?.max_installments ?? 1} className={inputCls} /></Field>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <label className="flex items-center gap-2 text-[13.5px] font-semibold"><input type="checkbox" name="discountable" defaultChecked={p?.discountable ?? true} className="size-4 accent-brand" />İndirim uygulanabilir</label>
        <label className="flex items-center gap-2 text-[13.5px] font-semibold"><input type="checkbox" name="on_sale" defaultChecked={p?.on_sale ?? true} className="size-4 accent-brand" />Satışta (kasada görünür)</label>
      </div>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button variant="primary" disabled={pending}>{p ? "Kaydet" : "Paketi ekle"}</Button></div>
    </form>
  );
}

export function NewPackage() {
  const [open, setOpen] = useState(false);
  const [k, setK] = useState(0);
  if (!open) return <Button variant="primary" onClick={() => setOpen(true)}>Yeni paket</Button>;
  return <div className="w-full"><PackageForm key={k} onDone={() => setK((x) => x + 1)} /></div>;
}
