"use client";
import { useActionState } from "react";
import { addProduct, deleteProduct, editProduct, saveProduct } from "./actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import { CATEGORY } from "@/lib/ops";

type P = { id: string; name: string; category: string; price: number; member_price: number | null; unit: string; on_sale: boolean; track_stock: boolean; stock: number | null; cost?: number | null; min_stock?: number | null; used?: boolean };
const small = "h-9 w-24 rounded-lg border border-line px-2.5 text-[13.5px] outline-none focus:border-brand disabled:bg-soft";

export function ProductRow({ p, admin }: { p: P; admin: boolean }) {
  return (
    <div className="border-b border-soft last:border-0">
      <QuickRow p={p} admin={admin} />
      {admin && (
        <details className="group px-5 pb-3">
          <summary className="cursor-pointer list-none text-[12.5px] font-semibold text-brand">Ad, kategori, birim, maliyet <span className="group-open:hidden">›</span></summary>
          <EditProduct p={p} />
        </details>
      )}
    </div>
  );
}

function EditProduct({ p }: { p: P }) {
  const [s, action, pending] = useActionState(editProduct, null);
  return (
    <form action={action} className="mt-3 flex flex-col gap-3 rounded-xl bg-[#FAFAF8] p-4">
      <input type="hidden" name="id" value={p.id} />
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(140px,1fr))]">
        <Field label="Ürün adı"><input name="name" required defaultValue={p.name} className={inputCls} /></Field>
        <Field label="Kategori"><select name="category" defaultValue={p.category} className={inputCls}>{Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Birim"><select name="unit" defaultValue={p.unit} className={inputCls}>{["adet", "sayfa", "paket", "çift", "dilim", "bardak"].map((u) => <option key={u}>{u}</option>)}</select></Field>
        <Field label="Maliyet (₺)" hint="Kâr hesabı için"><input name="cost" inputMode="decimal" defaultValue={p.cost ?? ""} className={inputCls} /></Field>
        <Field label="Asgari stok" hint="Altına düşünce uyarı"><input name="min_stock" inputMode="numeric" defaultValue={p.min_stock ?? ""} className={inputCls} /></Field>
      </div>
      <label className="flex items-center gap-2 text-[13.5px] font-semibold"><input type="checkbox" name="track_stock" defaultChecked={p.track_stock} className="size-4 accent-brand" />Stok takibi yap</label>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="primary" disabled={pending}>Kaydet</Button>
        <ConfirmButton small formAction={deleteProduct} message={p.used ? `“${p.name}” satış geçmişinde var. Silinmeyecek, satıştan kaldırılacak. Devam edilsin mi?` : `“${p.name}” kalıcı olarak silinsin mi?`}>{p.used ? "Satıştan kaldır" : "Ürünü sil"}</ConfirmButton>
      </div>
    </form>
  );
}

function QuickRow({ p, admin }: { p: P; admin: boolean }) {
  const [s, action, pending] = useActionState(saveProduct, null);
  const low = p.track_stock && (p.stock ?? 0) <= 5;
  return (
    <form action={action} className="grid items-center gap-3 px-5 py-3 md:grid-cols-[minmax(0,1.6fr)_repeat(4,auto)_auto]">
      <input type="hidden" name="id" value={p.id} />
      <div className="flex flex-col"><span className="text-[14.5px] font-semibold">{p.name}{!p.on_sale && <span className="ml-2 rounded-full bg-soft px-2 py-0.5 text-[11px] text-muted">satışta değil</span>}</span><span className="text-[12.5px] text-subtle">{CATEGORY[p.category]} · /{p.unit}</span></div>
      <label className="flex items-center gap-2 text-[12.5px] text-muted">Fiyat<input name="price" defaultValue={p.price} disabled={!admin} inputMode="decimal" className={small} /></label>
      <label className="flex items-center gap-2 text-[12.5px] text-muted">Üyeye<input name="member_price" defaultValue={p.member_price ?? ""} placeholder="—" disabled={!admin} inputMode="decimal" className={small} /></label>
      <span className={`tnum text-[13px] font-semibold ${low ? "text-bad" : "text-muted"}`}>{p.track_stock ? <label className="flex items-center gap-2">Stok {p.stock}<input name="stock_add" placeholder="+ ekle" disabled={!admin} inputMode="numeric" className={small + " w-20"} /></label> : "Stok takibi yok"}</span>
      <label className="flex items-center gap-2 text-[13px] font-semibold"><input type="checkbox" name="on_sale" defaultChecked={p.on_sale} disabled={!admin} className="size-4 accent-brand" />Satışta</label>
      <div className="flex items-center justify-end gap-2">
        {s?.ok && <span className="text-[12.5px] font-semibold text-ok">✓</span>}
        {s?.error && <span role="alert" className="text-[12.5px] text-bad">{s.error}</span>}
        {admin && <Button disabled={pending} className="min-h-9">Kaydet</Button>}
      </div>
    </form>
  );
}

export function AddProductForm() {
  const [s, action, pending] = useActionState(addProduct, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
        <Field label="Ürün adı"><input name="name" required className={inputCls} /></Field>
        <Field label="Kategori"><select name="category" className={inputCls}>{Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Fiyat (₺)"><input name="price" required inputMode="decimal" className={inputCls} /></Field>
        <Field label="Üye fiyatı (₺)"><input name="member_price" inputMode="decimal" className={inputCls} /></Field>
        <Field label="Birim"><select name="unit" className={inputCls}>{["adet", "sayfa", "paket", "çift", "dilim", "bardak"].map((u) => <option key={u}>{u}</option>)}</select></Field>
        <Field label="Başlangıç stoku"><input name="stock" inputMode="numeric" className={inputCls} placeholder="Stok takibi varsa" /></Field>
      </div>
      <label className="flex items-center gap-2 text-[13.5px] font-semibold"><input type="checkbox" name="track_stock" className="size-4 accent-brand" />Stok takibi yap (satışta düşer, iptalde geri eklenir)</label>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button variant="primary" disabled={pending}>Ürün ekle</Button></div>
    </form>
  );
}
