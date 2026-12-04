"use client";
import { useActionState, useEffect, useMemo, useState } from "react";
import { BadgePercent, CalendarDays, CircleExclamationPoint, Gift, Wallet } from "lucide-react";
import { sellPackage } from "./actions";
import { Alert, Button, Card, CardTitle, Field, inputCls } from "@/components/ui";
import { MemberPicker } from "@/components/member-picker";
import type { MemberHit } from "@/app/(panel)/adisyon/actions";
import type { Discount } from "@/lib/ops";
import { addDays, date, tl } from "@/lib/format";

type Pkg = { id: string; code: string; name: string; kind: string; price: number; duration_days: number | null; freeze_days: number; discountable: boolean; max_installments: number };

export function SellForm({ pkgs, member, today, suggestedStart, initialPkg, discounts, referralDays, cap, active, hasCurrent, admin, onDone }: {
  pkgs: Pkg[]; member: MemberHit & { ends_on?: string | null } | null; today: string; suggestedStart: string; initialPkg?: string;
  discounts: Discount[]; referralDays: number; cap: number | null; active: number; hasCurrent: boolean; admin: boolean;
  /** Pencere içinde kullanılırken: kayıt bitince yönlendirme yerine çağrılır */
  onDone?: (r: { id: string; member_id: string }) => void;
}) {
  const [state, action, pending] = useActionState(sellPackage, null);
  useEffect(() => { if (state && "ok" in state && state.ok) onDone?.(state); }, [state, onDone]);
  const [pkgId, setPkgId] = useState(pkgs.find((p) => p.code === initialPkg)?.id ?? pkgs.find((p) => p.code === "aylik")?.id ?? pkgs[0]?.id);
  const [code, setCode] = useState("");
  const [custom, setCustom] = useState(10);
  const [start, setStart] = useState(suggestedStart);
  const [pay, setPay] = useState<"card" | "cash" | "transfer">("card");
  const [inst, setInst] = useState(1);
  const [firstPaid, setFirstPaid] = useState(true);
  const [mem, setMem] = useState<MemberHit | null>(member);
  const pkg = pkgs.find((p) => p.id === pkgId);
  const usable = discounts.filter((d) => pkg && pkg.discountable && d.packages.includes(pkg.code));
  const pct = code === "ozel" ? custom : usable.find((d) => d.code === code)?.pct ?? 0;
  const total = useMemo(() => (pkg ? Math.round(pkg.price * (1 - pct / 100)) : 0), [pkg, pct]);
  const ends = pkg ? addDays(start, (pkg.duration_days ?? 300) - 1) : start;
  const maxInst = pay === "cash" ? 1 : pkg?.max_installments ?? 1;
  const capFull = cap != null && active >= cap && !hasCurrent && !(mem && ["Aktif", "Bitiyor", "Donduruldu"].includes(mem.display_status));
  const plan = pay === "transfer" && inst > 1 ? Array.from({ length: inst }, (_, i) => ({ i: i + 1, due: addMonths(start, i), amt: i < inst - 1 ? Math.floor(total / inst) : total - Math.floor(total / inst) * (inst - 1) })) : [];

  return (
    <form action={action} className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      {onDone && <input type="hidden" name="stay" value="1" />}
      <div className="flex flex-col gap-4">
        <Card>
          <CardTitle icon={Wallet} sub="Satış bu üyenin kartına işlenir">1. Üye</CardTitle>
          <MemberPicker name="member_id" label="Üye" initial={member} onChange={setMem} />
          {capFull && (
            <div className="flex items-start gap-3 rounded-xl border border-[#F2D28B] bg-warn-tint p-3.5 text-[13.5px] text-warn">
              <CircleExclamationPoint size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="flex flex-col gap-1.5"><b>Üye tavanı dolu ({active} / {cap})</b><span>Yeni üyeyi bekleme listesine alın. Yönetici zorunlu durumda tavanı aşarak satabilir.</span>
                {admin && <label className="flex items-center gap-2 font-semibold"><input type="checkbox" name="override_cap" className="size-4 accent-brand" />Tavanı aşarak sat</label>}</div>
            </div>
          )}
        </Card>

        <Card>
          <CardTitle>2. Paket</CardTitle>
          <div role="radiogroup" className="grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(190px,1fr))]">
            {pkgs.map((p) => {
              const on = p.id === pkgId;
              const perDay = p.duration_days ? Math.round(p.price / p.duration_days) : null;
              return (
                <label key={p.id} className={`flex cursor-pointer flex-col gap-1.5 rounded-xl border-2 p-4 transition ${on ? "border-brand bg-brand-tint/60" : "border-line bg-white hover:border-[#CBD5FF]"}`}>
                  <span className="flex items-center justify-between text-[15px] font-semibold">{p.name}
                    <input type="radio" name="package_id" value={p.id} checked={on} onChange={() => { setPkgId(p.id); setCode(""); setInst(1); }} className="size-4 accent-brand" /></span>
                  <span className={`tnum text-[22px] font-semibold tracking-tight ${on ? "text-brand" : ""}`}>{tl(p.price)}</span>
                  <span className="text-[12.5px] text-subtle">{p.duration_days ? `${p.duration_days} gün` : "Sezonluk"}{perDay ? ` · günü ${perDay} ₺` : ""}{p.freeze_days ? ` · ${p.freeze_days} gün dondurma` : ""}</span>
                </label>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardTitle icon={CalendarDays}>3. Başlangıç ve indirim</CardTitle>
          <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
            <Field label="Başlangıç" hint={suggestedStart !== today ? "Mevcut üyeliğin bitişinden sonrası önerildi" : undefined}>
              <input type="date" name="starts_on" value={start} min={addDays(today, -7)} onChange={(e) => setStart(e.target.value)} className={inputCls} /></Field>
            <Field label="İndirim" hint={pkg && !pkg.discountable ? `${pkg.name} indirimsizdir` : "İndirimler birleşmez, en fazla %20"}>
              <select name="discount" value={code} onChange={(e) => setCode(e.target.value)} disabled={!pkg?.discountable} className={inputCls}>
                <option value="">İndirim yok</option>
                {usable.map((d) => <option key={d.code} value={d.code}>{d.label} · %{d.pct}</option>)}
                {admin && pkg?.discountable && <option value="ozel">Özel indirim (yönetici)</option>}
              </select>
            </Field>
            {code === "ozel" && <Field label="Oran (%)"><input name="custom_pct" type="number" min={1} max={20} value={custom} onChange={(e) => setCustom(Number(e.target.value))} className={inputCls} /></Field>}
            {code && <Field label="İndirim açıklaması" hint="Örn. kardeşi Ali Kaya, okul adı"><input name="discount_reason" required={code === "ozel" || code === "kardes" || code === "kurum"} className={inputCls} /></Field>}
          </div>
          {pkg && ["aylik", "yillik", "hedef"].includes(pkg.code) && (
            <div className="flex flex-col gap-2 rounded-xl border border-line bg-[#FAFAF8] p-3.5">
              <span className="flex items-center gap-2 text-[13.5px] font-semibold"><Gift size={16} className="text-brand" aria-hidden="true" />Arkadaşını getir</span>
              <MemberPicker name="referrer" label="Getiren üye (isteğe bağlı)" placeholder="Getiren üyeyi ara" />
              <span className="text-[12.5px] text-subtle">Getiren üyenin aktif üyeliğine {referralDays} gün otomatik eklenir ve kartına not düşülür.</span>
            </div>
          )}
        </Card>

        <Card>
          <CardTitle>4. Ödeme</CardTitle>
          <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
            <Field label="Ödeme yöntemi">
              <select name="payment" value={pay} onChange={(e) => { const v = e.target.value as typeof pay; setPay(v); if (v === "cash") setInst(1); }} className={inputCls}>
                <option value="card">Kredi kartı</option><option value="cash">Nakit</option><option value="transfer">Havale / EFT</option>
              </select></Field>
            <Field label="Taksit" hint={pay === "transfer" ? "Havalede aylık ödeme planı oluşur" : pay === "card" ? "Kart taksidini banka yönetir" : undefined}>
              <select name="installments" value={inst} onChange={(e) => setInst(Number(e.target.value))} className={inputCls}>
                {Array.from({ length: maxInst }, (_, i) => <option key={i} value={i + 1}>{i === 0 ? "Peşin" : `${i + 1} taksit`}</option>)}
              </select></Field>
            {pay !== "transfer" && <Field label="POS fiş no"><input name="pos" required className={inputCls} placeholder="Örn. 4472" /></Field>}
          </div>
          {plan.length > 0 && (
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-[13.5px] font-semibold"><input type="checkbox" name="first_paid" checked={firstPaid} onChange={(e) => setFirstPaid(e.target.checked)} className="size-4 accent-brand" />İlk taksit bugün tahsil edildi</label>
              <div className="grid gap-1.5 rounded-xl border border-line p-3 text-[13px] [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]">
                {plan.map((p) => <div key={p.i} className="tnum flex justify-between rounded-lg bg-[#FAFAF8] px-2.5 py-1.5"><span className="text-muted">{p.i}. {date(p.due, { day: "numeric", month: "short" })}</span><b>{tl(p.amt)}</b></div>)}
              </div>
            </div>
          )}
          <Field label="Satış notu"><input name="note" className={inputCls} placeholder="İsteğe bağlı" /></Field>
        </Card>
      </div>

      <Card className={onDone ? "lg:sticky lg:top-0" : "lg:sticky lg:top-24"}>
        <CardTitle icon={BadgePercent}>Özet</CardTitle>
        {[["Üye", mem?.full_name ?? "—"], ["Paket", pkg?.name ?? "—"], ["Dönem", `${date(start)} – ${date(ends)}`], ["Dondurma hakkı", `${pkg?.freeze_days ?? 0} gün`], ["Liste fiyatı", tl(pkg?.price)], ["İndirim", pct ? `%${pct} · −${tl((pkg?.price ?? 0) - total)}` : "—"], ["Ödeme", inst > 1 ? `${inst} × ${tl(Math.round(total / inst))}` : "Peşin"]].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 text-[14px]"><span className="text-muted">{k}</span><span className="text-right font-medium">{v}</span></div>
        ))}
        <div className="flex items-baseline justify-between border-t-[1.5px] border-line pt-3"><span className="text-[14px] font-semibold">Toplam</span><span className="tnum text-[28px] font-semibold tracking-tight">{tl(total)}</span></div>
        {state && "error" in state && state.error && <Alert tone="error">{state.error}</Alert>}
        <Button variant="primary" disabled={pending || !mem} className="min-h-12 text-[15px]">{pending ? "Kaydediliyor…" : "Satışı kaydet"}</Button>
        <p className="text-[12.5px] text-subtle">Tahsilatı POS&apos;tan alıp fiş numarasını girin. Kurallar (indirim, taksit, tavan) sunucuda da denetlenir.</p>
      </Card>
    </form>
  );
}

function addMonths(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00Z"); const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + n); if (d.getUTCDate() < day) d.setUTCDate(0);
  return d.toISOString().slice(0, 10);
}
