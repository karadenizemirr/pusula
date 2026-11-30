"use client";
import { useActionState } from "react";
import { addStaff, saveCapacity, saveRules } from "./actions";
import { Button, Card, CardTitle, Field, inputCls } from "@/components/ui";

const Msg = ({ s }: { s: { error?: string; ok?: string } | null }) =>
  s?.error ? <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{s.error}</p>
  : s?.ok ? <p role="status" className="rounded-xl bg-ok-tint px-3.5 py-2.5 text-[13px] font-medium text-ok">{s.ok}</p> : null;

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

type D = { code: string; label: string; pct: number };
export function RulesForm({ cap, active, referral, discounts, disabled }: { cap: number | null; active: number; referral: number; discounts: D[]; disabled: boolean }) {
  const [s, action, pending] = useActionState(saveRules, null);
  const get = (c: string, l: string) => discounts.find((d) => d.code === c) ?? { code: c, label: l, pct: 0 };
  return (
    <form action={action}><Card>
      <CardTitle sub="Paket satışında sunucu tarafında uygulanır">Satış kuralları</CardTitle>
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        <Field label="Üye tavanı" hint={`Şu an ${active} aktif üye. Boş bırakılırsa sınır yok.`}><input name="member_cap" type="number" min={1} defaultValue={cap ?? ""} disabled={disabled} className={inputCls} placeholder="Örn. 70" /></Field>
        <Field label="Arkadaşını getir (gün)" hint="Getiren üyeye eklenen ücretsiz gün"><input name="referral_bonus_days" type="number" min={0} max={60} defaultValue={referral} disabled={disabled} className={inputCls} /></Field>
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold">İndirimler (yalnızca aylık pakette, birleşmez, en fazla %20)</span>
        {[get("acilis", "Açılış öncesi kayıt"), get("kardes", "Kardeş"), get("kurum", "Kurum anlaşması")].map((d) => (
          <div key={d.code} className="grid items-center gap-2 sm:grid-cols-[1fr_120px]">
            <input name={`label_${d.code}`} defaultValue={d.label} disabled={disabled} aria-label="İndirim adı" className={inputCls} />
            <label className="flex items-center gap-2 text-[13px] text-muted">%<input name={`pct_${d.code}`} type="number" min={0} max={20} defaultValue={d.pct} disabled={disabled} aria-label={`${d.label} oranı`} className={inputCls} /></label>
          </div>
        ))}
        <span className="text-[12px] text-subtle">Oranı 0 yapılan indirim satış ekranından kalkar. Yönetici ayrıca nedenini yazarak özel indirim yapabilir.</span>
      </div>
      <Msg s={s} />
      {!disabled && <div><Button variant="primary" disabled={pending}>Kuralları kaydet</Button></div>}
    </Card></form>
  );
}
