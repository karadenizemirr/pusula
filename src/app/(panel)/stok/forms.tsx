"use client";
import { useActionState, useState } from "react";
import { stockAdjust, stockIn } from "./actions";
import { Alert, Button, Field, inputCls } from "@/components/ui";

type P = { id: string; name: string; stock: number | null; cost: number | null };
export function StockForms({ products, suppliers }: { products: P[]; suppliers: { id: string; name: string }[] }) {
  const [tab, setTab] = useState<"in" | "count" | "waste">("in");
  const [a, inAction, p1] = useActionState(stockIn, null);
  const [b, adjAction, p2] = useActionState(stockAdjust, null);
  const s = tab === "in" ? a : b;
  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" className="inline-flex gap-1 self-start rounded-xl bg-soft p-1">
        {([["in", "Stok girişi"], ["count", "Sayım"], ["waste", "Fire / iade"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-8 rounded-lg px-3 text-[13px] font-semibold ${tab === k ? "bg-white shadow-card" : "text-muted"}`}>{l}</button>
        ))}
      </div>
      <form action={tab === "in" ? inAction : adjAction} className="flex flex-col gap-3" key={tab}>
        <Field label="Ürün"><select name="product_id" required className={inputCls}>{products.map((x) => <option key={x.id} value={x.id}>{x.name} (stok {x.stock ?? 0})</option>)}</select></Field>
        {tab === "in" ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Adet"><input name="qty" required inputMode="numeric" className={inputCls} /></Field>
              <Field label="Birim maliyet (₺)" hint="Kâr hesabı için"><input name="unit_cost" inputMode="decimal" className={inputCls} /></Field>
              <Field label="Tedarikçi"><select name="supplier_id" className={inputCls}><option value="">—</option>{suppliers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
              <Field label="Ödeme"><select name="method" className={inputCls}><option value="cash">Nakit (kasadan)</option><option value="transfer">Havale</option><option value="card">Kart</option></select></Field>
            </div>
            <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="as_expense" defaultChecked className="size-4 accent-brand" />Tutarı gider olarak da kaydet</label>
          </>
        ) : (
          <>
            <input type="hidden" name="kind" value={tab === "count" ? "count" : "waste"} />
            <Field label={tab === "count" ? "Sayılan adet" : "Fire / iade adedi"}><input name="value" required inputMode="numeric" className={inputCls} /></Field>
            <Field label="Açıklama"><input name="note" required={tab !== "count"} className={inputCls} placeholder={tab === "count" ? "İsteğe bağlı" : "Örn. son kullanma tarihi geçti"} /></Field>
          </>
        )}
        {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
        <div><Button variant="primary" disabled={p1 || p2}>Kaydet</Button></div>
      </form>
    </div>
  );
}
