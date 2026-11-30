"use client";
import { useActionState, useMemo, useState } from "react";
import { sellPackage } from "./actions";
import { Button, Card, CardTitle, Field, inputCls } from "@/components/ui";
import { addDays, date, tl } from "@/lib/format";

type Pkg = { id: string; name: string; price: number; duration_days: number | null; freeze_days: number; discountable: boolean; max_installments: number };
type Member = { id: string; full_name: string; member_no: number } | null;

export function SellForm({ pkgs, member, today, members }: { pkgs: Pkg[]; member: Member; today: string; members: { id: string; full_name: string; member_no: number }[] }) {
  const [state, action, pending] = useActionState(sellPackage, null);
  const [pkgId, setPkgId] = useState(pkgs.find((p) => p.name === "Aylık")?.id ?? pkgs[0]?.id);
  const [discount, setDiscount] = useState(0);
  const [start, setStart] = useState(today);
  const [inst, setInst] = useState(1);
  const pkg = pkgs.find((p) => p.id === pkgId);
  const total = useMemo(() => (pkg ? Math.round(pkg.price * (1 - discount / 100)) : 0), [pkg, discount]);

  return (
    <form action={action} className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(360px,1fr))]">
      <div className="flex flex-col gap-4">
        <Card>
          <CardTitle>1. Üye</CardTitle>
          {member ? (
            <><input type="hidden" name="member_id" value={member.id} /><div className="rounded-xl border border-line px-3.5 py-3 font-semibold">{member.full_name} <span className="font-normal text-muted">· No {member.member_no}</span></div></>
          ) : (
            <Field label="Üye seç"><select name="member_id" className={inputCls} required defaultValue=""><option value="" disabled>Seçin</option>{members.map((m) => <option key={m.id} value={m.id}>{m.full_name} · {m.member_no}</option>)}</select></Field>
          )}
        </Card>
        <Card>
          <CardTitle>2. Paket</CardTitle>
          <div role="radiogroup" className="grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(170px,1fr))]">
            {pkgs.map((p) => (
              <label key={p.id} className={`flex cursor-pointer flex-col gap-1.5 rounded-xl border-2 p-4 transition ${p.id === pkgId ? "border-brand bg-[#F2F5FF]" : "border-line bg-white"}`}>
                <span className="flex items-center justify-between font-bold">{p.name}
                  <input type="radio" name="package_id" value={p.id} checked={p.id === pkgId} onChange={() => { setPkgId(p.id); if (!p.discountable) setDiscount(0); setInst(1); }} className="size-4 accent-brand" /></span>
                <span className={`tnum text-[20px] font-semibold ${p.id === pkgId ? "text-brand" : ""}`}>{tl(p.price)}</span>
                <span className="text-[13px] text-subtle">{p.duration_days ? `${p.duration_days} gün` : ""}{p.freeze_days ? ` · ${p.freeze_days} gün dondurma` : ""}</span>
              </label>
            ))}
          </div>
        </Card>
        <Card>
          <CardTitle>3. Ayrıntılar</CardTitle>
          <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
            <Field label="Başlangıç"><input type="date" name="starts_on" value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} /></Field>
            <Field label="İndirim">
              <select name="discount" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} disabled={!pkg?.discountable} className={inputCls}>
                <option value={0}>İndirim yok</option><option value={10}>%10 · Kardeş / açılış</option><option value={15}>%15 · Kurum</option><option value={20}>%20</option>
              </select>
            </Field>
            {discount > 0 && <Field label="İndirim nedeni"><input name="discount_reason" className={inputCls} placeholder="Örn. kardeşi Ali Kaya" /></Field>}
            <Field label="Ödeme"><select name="payment" className={inputCls}><option value="card">Kredi kartı</option><option value="cash">Nakit</option><option value="transfer">Havale</option></select></Field>
            <Field label="Taksit"><select name="installments" value={inst} onChange={(e) => setInst(Number(e.target.value))} className={inputCls}>{Array.from({ length: pkg?.max_installments ?? 1 }, (_, i) => <option key={i} value={i + 1}>{i === 0 ? "Peşin" : `${i + 1} taksit`}</option>)}</select></Field>
            <Field label="POS fiş no"><input name="pos" className={inputCls} placeholder="Örn. 4472" /></Field>
          </div>
          <p className="rounded-xl bg-[#FAFAF8] px-3.5 py-2.5 text-[13px] text-muted border border-line">Yıllık, Hedef Paketi ve tek giriş indirimsizdir. Diğer indirimler birleşmez, en fazla %20.</p>
        </Card>
      </div>
      <Card>
        <CardTitle>Özet</CardTitle>
        {[["Paket", pkg?.name], ["Başlangıç", date(start)], ["Bitiş", pkg?.duration_days ? date(addDays(start, pkg.duration_days - 1)) : "—"], ["Dondurma hakkı", `${pkg?.freeze_days ?? 0} gün`], ["İndirim", discount ? `%${discount}` : "—"], ["Taksit", inst > 1 ? `${inst} × ${tl(Math.round(total / inst))}` : "Peşin"]].map(([k, v]) => (
          <div key={k} className="flex justify-between text-[14.5px]"><span className="text-muted">{k}</span><span>{v}</span></div>
        ))}
        <div className="flex justify-between border-t-[1.5px] border-line pt-3 text-[15px] font-semibold"><span>Toplam</span><span>{tl(total)}</span></div>
        <p className="text-[13px] text-subtle">Tahsilatı POS&apos;tan alın, fiş numarasını girin.</p>
        {state?.error && <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{state.error}</p>}
        <Button variant="primary" disabled={pending} className="min-h-12">{pending ? "Kaydediliyor…" : "Satışı kaydet"}</Button>
      </Card>
    </form>
  );
}
