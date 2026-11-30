"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Banknote, Check, CreditCard, Landmark, Minus, Plus, Search, ShoppingBasket, Trash, UserRound, X } from "lucide-react";
import { createSale, searchMembers, type MemberHit } from "./actions";
import { Alert, Avatar, Badge, Button } from "@/components/ui";
import { CATEGORY } from "@/lib/ops";
import { initials, tl } from "@/lib/format";

type Product = { id: string; name: string; category: string; price: number; member_price: number | null; unit: string; track_stock: boolean; stock: number | null };
type Line = { p: Product; qty: number };
const PAYS = [{ v: "cash", l: "Nakit", i: Banknote }, { v: "card", l: "Kart", i: CreditCard }, { v: "transfer", l: "Havale", i: Landmark }] as const;

export function Pos({ products }: { products: Product[] }) {
  const cats = useMemo(() => [...new Set(products.map((p) => p.category))], [products]);
  const [cat, setCat] = useState(cats[0] ?? "bar");
  const [lines, setLines] = useState<Line[]>([]);
  const [member, setMember] = useState<MemberHit | null>(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<MemberHit[]>([]);
  const [pay, setPay] = useState<"cash" | "card" | "transfer">("cash");
  const [pos, setPos] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState<{ receipt_no: number; total: number } | null>(null);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length < 2) { setHits([]); return; }
    timer.current = setTimeout(async () => setHits(await searchMembers(q)), 250);
  }, [q]);

  const isMember = !!member && ["Aktif", "Bitiyor"].includes(member.display_status);
  const unit = (p: Product) => (isMember && p.member_price != null ? p.member_price : p.price);
  const total = lines.reduce((s, l) => s + unit(l.p) * l.qty, 0);
  const add = (p: Product, n = 1) => { setDone(null); setLines((ls) => { const i = ls.findIndex((l) => l.p.id === p.id); if (i < 0) return [...ls, { p, qty: n }]; const c = [...ls]; c[i] = { ...c[i], qty: c[i].qty + n }; return c; }); };
  const setQty = (id: string, qty: number) => setLines((ls) => (qty <= 0 ? ls.filter((l) => l.p.id !== id) : ls.map((l) => (l.p.id === id ? { ...l, qty } : l))));
  const reset = () => { setLines([]); setMember(null); setQ(""); setPos(""); setNote(""); setPay("cash"); };

  const submit = () => start(async () => {
    setMsg(null);
    const r = await createSale({ member_id: member?.id ?? null, items: lines.map((l) => ({ product_id: l.p.id, qty: l.qty })), payment: pay, pos, note });
    if (!r.ok) { setMsg(r.message); return; }
    setDone({ receipt_no: r.receipt_no, total: Number(r.total) }); reset();
  });

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-card">
        <div role="tablist" aria-label="Kategori" className="flex flex-wrap gap-1.5">
          {cats.map((c) => (
            <button key={c} role="tab" aria-selected={c === cat} onClick={() => setCat(c)}
              className={`min-h-9 rounded-xl px-3.5 text-[13.5px] font-semibold transition ${c === cat ? "bg-night text-white" : "bg-soft text-muted hover:text-ink"}`}>{CATEGORY[c] ?? c}</button>
          ))}
        </div>
        <div className="grid gap-2.5 [grid-template-columns:repeat(auto-fill,minmax(150px,1fr))]">
          {products.filter((p) => p.category === cat).map((p) => {
            const out = p.track_stock && (p.stock ?? 0) <= 0;
            const inCart = lines.find((l) => l.p.id === p.id)?.qty;
            return (
              <button key={p.id} type="button" onClick={() => add(p)}
                className={`relative flex min-h-[92px] flex-col items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition hover:border-brand hover:shadow-card ${inCart ? "border-brand bg-brand-tint/50" : "border-line bg-white"}`}>
                <span className="text-[14px] font-semibold leading-snug">{p.name}</span>
                <span className="flex w-full items-end justify-between gap-2">
                  <span className="tnum text-[15px] font-semibold text-brand">{tl(unit(p))}<span className="text-[11.5px] font-medium text-subtle"> /{p.unit}</span></span>
                  {p.track_stock && <span className={`text-[11.5px] font-semibold ${out ? "text-bad" : "text-subtle"}`}>{out ? "Stok yok" : `Stok ${p.stock}`}</span>}
                </span>
                {inCart && <span className="tnum absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-brand text-[12px] font-bold text-white">{inCart}</span>}
              </button>
            );
          })}
        </div>
        {cat === "fotokopi" && <p className="text-[12.5px] text-subtle">Sayfa adedini sepette yazın. 50 sayfanın üstü için &quot;50+ sayfa&quot; kalemini seçin.</p>}
      </section>

      <aside className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-card lg:sticky lg:top-24">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold"><ShoppingBasket size={17} aria-hidden="true" />Adisyon</h2>
          {lines.length > 0 && <button onClick={reset} className="text-[12.5px] font-semibold text-muted hover:text-bad">Temizle</button>}
        </div>

        {member ? (
          <div className="flex items-center gap-3 rounded-xl border border-line bg-[#FAFAF8] p-3">
            <Avatar text={initials(member.full_name)} size={36} />
            <div className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{member.full_name}</span><span className="text-[12px] text-muted">No {member.member_no} · {isMember ? "üye fiyatı uygulanıyor" : "aktif üyeliği yok"}</span></div>
            <button onClick={() => setMember(null)} aria-label="Üyeyi kaldır" className="rounded-lg p-1.5 text-subtle hover:bg-soft hover:text-ink"><X size={16} /></button>
          </div>
        ) : (
          <div className="relative">
            <label className="relative block">
              <span className="sr-only">Üye ara (isteğe bağlı)</span>
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden="true" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Üye ekle: ad, no, telefon (isteğe bağlı)" className="h-10 w-full rounded-xl border border-line pl-9 pr-3 text-[13.5px] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10" />
            </label>
            {hits.length > 0 && (
              <ul className="absolute inset-x-0 top-11 z-10 overflow-hidden rounded-xl border border-line bg-white shadow-pop">
                {hits.map((h) => (
                  <li key={h.id}><button onClick={() => { setMember(h); setQ(""); setHits([]); }} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-soft">
                    <UserRound size={16} className="text-subtle" aria-hidden="true" /><span className="flex-1 text-[13.5px] font-semibold">{h.full_name}<span className="font-normal text-muted"> · {h.member_no}</span></span><Badge>{h.display_status}</Badge>
                  </button></li>
                ))}
              </ul>
            )}
          </div>
        )}

        <ul className="flex flex-col divide-y divide-soft" aria-label="Sepet">
          {lines.map((l) => (
            <li key={l.p.id} className="flex items-center gap-2 py-2.5">
              <div className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-medium">{l.p.name}</span><span className="tnum text-[12px] text-subtle">{tl(unit(l.p))} × {l.qty}</span></div>
              <div className="flex items-center rounded-lg border border-line">
                <button onClick={() => setQty(l.p.id, l.qty - 1)} aria-label={`${l.p.name} azalt`} className="flex size-8 items-center justify-center text-muted hover:text-ink">{l.qty === 1 ? <Trash size={14} /> : <Minus size={14} />}</button>
                <input aria-label={`${l.p.name} adet`} value={l.qty} inputMode="numeric" onChange={(e) => setQty(l.p.id, Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0))} className="tnum h-8 w-11 border-x border-line text-center text-[13.5px] outline-none" />
                <button onClick={() => setQty(l.p.id, l.qty + 1)} aria-label={`${l.p.name} artır`} className="flex size-8 items-center justify-center text-muted hover:text-ink"><Plus size={14} /></button>
              </div>
              <span className="tnum w-20 text-right text-[14px] font-semibold">{tl(unit(l.p) * l.qty)}</span>
            </li>
          ))}
          {!lines.length && <li className="py-8 text-center text-[13.5px] text-subtle">Soldan ürün seçin.</li>}
        </ul>

        <div className="flex items-baseline justify-between border-t-[1.5px] border-line pt-3"><span className="text-[14px] font-semibold">Toplam</span><span className="tnum text-[26px] font-semibold tracking-tight">{tl(total)}</span></div>

        <div role="radiogroup" aria-label="Ödeme" className="grid grid-cols-3 gap-1.5">
          {PAYS.map(({ v, l, i: I }) => (
            <button key={v} role="radio" aria-checked={pay === v} onClick={() => setPay(v)}
              className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl border text-[12.5px] font-semibold transition ${pay === v ? "border-brand bg-brand-tint text-brand-dark" : "border-line text-muted hover:text-ink"}`}><I size={16} aria-hidden="true" />{l}</button>
          ))}
        </div>
        {pay === "card" && <label className="flex flex-col gap-1.5 text-[13px] font-semibold">POS fiş no<input value={pos} onChange={(e) => setPos(e.target.value)} placeholder="Örn. 4472" className="h-10 rounded-xl border border-line px-3 text-[14px] font-normal outline-none focus:border-brand" /></label>}
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Not<input value={note} onChange={(e) => setNote(e.target.value)} placeholder="İsteğe bağlı" className="h-10 rounded-xl border border-line px-3 text-[14px] font-normal outline-none focus:border-brand" /></label>
        {msg && <Alert tone="error">{msg}</Alert>}
        {done && <p role="status" className="flex items-center gap-2 rounded-xl bg-ok-tint px-3.5 py-2.5 text-[13px] font-semibold text-ok"><Check size={16} aria-hidden="true" />Adisyon #{done.receipt_no} kaydedildi · {tl(done.total)}</p>}
        <Button variant="primary" className="min-h-12 text-[15px]" disabled={pending || !lines.length} onClick={submit}>{pending ? "Kaydediliyor…" : `Tahsil et · ${tl(total)}`}</Button>
        <p className="text-[12px] text-subtle">Fiyatlar <Link href="/urunler" className="font-semibold text-brand">Ürünler</Link> sayfasından yönetilir. Aktif üyeye üye fiyatı otomatik uygulanır.</p>
      </aside>
    </div>
  );
}
