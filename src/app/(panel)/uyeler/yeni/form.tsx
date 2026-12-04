"use client";
import { useActionState, useEffect } from "react";
import { createMember } from "../actions";
import { Button, Card, Field, inputCls } from "@/components/ui";

export function NewMemberForm({ onDone, bare }: { onDone?: (r: { id: string; candidate: boolean }) => void; bare?: boolean } = {}) {
  const [state, action, pending] = useActionState(createMember, null);
  useEffect(() => { if (state && "ok" in state && state.ok) onDone?.(state); }, [state, onDone]);
  return (
    <form action={action}>
      {onDone && <input type="hidden" name="stay" value="1" />}
      <Card className={bare ? "border-0 p-0 shadow-none" : "max-w-3xl"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ad soyad"><input name="full_name" required data-autofocus className={inputCls} /></Field>
          <Field label="Telefon"><input name="phone" required inputMode="tel" placeholder="05xx xxx xx xx" className={inputCls} /></Field>
          <Field label="Sınav">
            <select name="exam" className={inputCls}><option value="">Seçin</option>{["YKS", "LGS", "KPSS", "ALES", "DGS", "Diğer"].map((e) => <option key={e}>{e}</option>)}</select>
          </Field>
          <Field label="Doğum yılı"><input name="birth_year" inputMode="numeric" placeholder="2008" className={inputCls} /></Field>
          <Field label="Veli telefonu" hint="18 yaş altı üyeler için zorunlu."><input name="guardian_phone" inputMode="tel" className={inputCls} /></Field>
        </div>
        <label className="flex items-start gap-2.5 text-[14.5px]"><input type="checkbox" name="kvkk" className="mt-1 size-4 accent-brand" required /> KVKK aydınlatma metni üyeye okutuldu ve onaylandı.</label>
        <label className="flex items-start gap-2.5 text-[14.5px]"><input type="checkbox" name="ranking_consent" className="mt-1 size-4 accent-brand" /> Salon ekranında ve sıralamada adı görünebilir (açık rıza).</label>
        <label className="flex items-start gap-2.5 text-[14.5px]"><input type="checkbox" name="candidate" className="mt-1 size-4 accent-brand" /> Şimdilik aday olarak kaydet (paket satmadan).</label>
        {state && "error" in state && state.error && <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{state.error}</p>}
        <div><Button variant="primary" disabled={pending} className="min-h-12 px-6 text-[15px]">{pending ? "Kaydediliyor…" : onDone ? "Kaydet, paket seçimine geç" : "Kaydet ve devam et"}</Button></div>
      </Card>
    </form>
  );
}
