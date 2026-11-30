"use client";
import { useActionState } from "react";
import { addLead } from "./actions";
import { Alert, Button, Field, inputCls } from "@/components/ui";

export function LeadForm() {
  const [s, action, pending] = useActionState(addLead, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(170px,1fr))]">
        <Field label="Ad soyad"><input name="full_name" required className={inputCls} /></Field>
        <Field label="Telefon"><input name="phone" required inputMode="tel" className={inputCls} placeholder="05xx xxx xx xx" /></Field>
        <Field label="Sınav"><select name="exam" className={inputCls}><option value="">—</option>{["YKS", "LGS", "KPSS", "ALES", "DGS", "Diğer"].map((e) => <option key={e}>{e}</option>)}</select></Field>
        <Field label="İlgilendiği"><select name="interest" className={inputCls}><option value="">Karar vermedi</option><option value="tek_giris">Tek giriş</option><option value="aylik">Aylık</option><option value="yillik">Yıllık</option><option value="deneme">Deneme kulübü</option></select></Field>
        <Field label="Kaynak"><select name="source" className={inputCls}><option value="panel">Kasa / yüz yüze</option><option value="telefon">Telefon</option><option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option><option value="web">Web sitesi</option><option value="tavsiye">Tavsiye</option></select></Field>
        <Field label="Veli telefonu"><input name="guardian_phone" inputMode="tel" className={inputCls} placeholder="18 yaş altı için" /></Field>
      </div>
      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="kvkk" required className="size-4 accent-brand" />KVKK aydınlatması yapıldı, aranmayı kabul etti</label>
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" name="status" value="waitlist" className="size-4 accent-brand" />Doğrudan bekleme listesine al</label>
      </div>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button variant="primary" disabled={pending}>Ön kayıt ekle</Button></div>
    </form>
  );
}
