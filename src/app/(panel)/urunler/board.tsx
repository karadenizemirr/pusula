"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Coffee, Cookie, PackagePlus, Pencil, Plus, Printer, Search, PenTool, Shapes, AlertTriangle, type LucideIcon } from "lucide-react";
import { Modal, Stepper, Switch, useToast } from "@/components/overlay";
import { Alert, Button, Empty, inputCls } from "@/components/ui";
import { CATEGORY } from "@/lib/ops";
import { tl } from "@/lib/format";
import { norm } from "@/components/nav";
import { Chip, Money, Section } from "../paketler/board";
import { addStock, removeProduct, upsertProduct } from "./actions";

export type Product = { id: string; name: string; category: string; price: number; member_price: number | null; cost: number | null; unit: string; on_sale: boolean; track_stock: boolean; stock: number | null; min_stock: number | null; used: boolean };

const CAT_ICON: Record<string, { i: LucideIcon; tone: string }> = {
  bar: { i: Coffee, tone: "bg-[#FFF6CC] text-[#7A5D00]" }, atistirmalik: { i: Cookie, tone: "bg-[#FDECEA] text-bad" },
  kirtasiye: { i: PenTool, tone: "bg-brand-tint text-brand" }, fotokopi: { i: Printer, tone: "bg-soft text-muted" }, diger: { i: Shapes, tone: "bg-violet-tint text-violet" },
};
const UNITS = ["adet", "bardak", "dilim", "paket", "sayfa", "çift"];
const margin = (price: number, cost: number | null) => (cost != null && price > 0 ? Math.round(((price - cost) / price) * 100) : null);
const isLow = (p: Product) => p.track_stock && (p.stock ?? 0) <= (p.min_stock ?? 5);

export function ProductsBoard({ products, admin }: { products: Product[]; admin: boolean }) {
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [edit, setEdit] = useState<Product | "new" | null>(null);
  const [stockFor, setStockFor] = useState<Product | null>(null);
  const list = useMemo(() => products.filter((p) => (!cat || p.category === cat) && (!onlyLow || isLow(p)) && (!q || norm(p.name).includes(norm(q)))), [products, cat, q, onlyLow]);
  const low = products.filter((p) => p.on_sale && isLow(p));
  const cats = Object.keys(CATEGORY).filter((c) => products.some((p) => p.category === c));

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        {[["Satıştaki ürün", String(products.filter((p) => p.on_sale).length)], ["Ortalama kâr marjı", (() => { const m = products.map((p) => margin(p.price, p.cost)).filter((x): x is number => x != null); return m.length ? `%${Math.round(m.reduce((a, b) => a + b, 0) / m.length)}` : "—"; })()], ["Stoğu azalan", String(low.length)]].map(([k, v], i) => (
          <button key={k} onClick={() => i === 2 && setOnlyLow((x) => !x)} className={`flex flex-col gap-1.5 rounded-2xl border bg-white p-4 text-left shadow-card ${i === 2 && low.length ? "border-[#F2D28B]" : "border-line"} ${i === 2 ? "hover:bg-[#FFFCF2]" : "cursor-default"}`}>
            <span className="text-[13px] font-medium text-muted">{k}</span>
            <span className={`tnum text-[26px] font-semibold leading-none tracking-tight ${i === 2 && low.length ? "text-warn" : ""}`}>{v}</span>
            {i === 2 && low.length > 0 && <span className="text-[12px] text-warn">{onlyLow ? "Tümünü göster" : "Yalnızca bunları göster"}</span>}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <nav className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1 shadow-card" aria-label="Kategori">
          {[["", "Tümü"], ...cats.map((c) => [c, CATEGORY[c]])].map(([k, l]) => (
            <button key={k} onClick={() => setCat(k)} aria-pressed={cat === k} className={`min-h-9 rounded-lg px-3 text-[13.5px] font-semibold ${cat === k ? "bg-night text-white" : "text-muted hover:bg-soft hover:text-ink"}`}>{l}</button>
          ))}
        </nav>
        <label className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <span className="sr-only">Ürün ara</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ürün ara" className={inputCls + " pl-9"} />
        </label>
        {admin && <Button variant="primary" icon={Plus} onClick={() => setEdit("new")} className="ml-auto">Yeni ürün</Button>}
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        {list.length === 0 ? <Empty icon={Coffee} title="Ürün bulunamadı" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-[14px]">
              <thead><tr className="bg-[#FAFAF8] text-left text-[12px] font-semibold text-subtle">
                {["Ürün", "Fiyat", "Üyeye", "Maliyet · marj", "Stok", "Durum", ""].map((h, i) => <th key={i} scope="col" className={`border-b border-line px-4 py-2.5 ${i > 0 && i < 4 ? "text-right" : ""}`}>{h}</th>)}
              </tr></thead>
              <tbody>
                {list.map((p) => {
                  const c = CAT_ICON[p.category] ?? CAT_ICON.diger;
                  const m = margin(p.price, p.cost);
                  const lowNow = isLow(p);
                  return (
                    <tr key={p.id} className={`group border-b border-soft last:border-0 hover:bg-[#FAFAF8] ${!p.on_sale ? "text-subtle" : ""}`}>
                      <td className="px-4 py-3">
                        <button onClick={() => admin && setEdit(p)} className="flex items-center gap-3 text-left" disabled={!admin}>
                          <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${c.tone}`}><c.i size={17} aria-hidden="true" /></span>
                          <span className="flex flex-col"><span className="font-semibold text-ink group-hover:text-brand">{p.name}</span><span className="text-[12px] text-subtle">{CATEGORY[p.category]} · {p.unit}</span></span>
                        </button>
                      </td>
                      <td className="tnum px-4 py-3 text-right font-semibold text-ink">{tl(p.price)}</td>
                      <td className="tnum px-4 py-3 text-right text-muted">{p.member_price != null ? tl(p.member_price) : "—"}</td>
                      <td className="tnum px-4 py-3 text-right text-muted">{p.cost != null ? <>{tl(p.cost)} <span className={`ml-1 rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold ${m != null && m < 30 ? "bg-warn-tint text-warn" : "bg-ok-tint text-ok"}`}>%{m}</span></> : "—"}</td>
                      <td className="px-4 py-3">
                        {p.track_stock ? (
                          <span className={`tnum inline-flex items-center gap-1.5 font-semibold ${lowNow ? "text-bad" : "text-ink"}`}>{lowNow && <AlertTriangle size={14} aria-hidden="true" />}{p.stock ?? 0}<span className="text-[12px] font-normal text-subtle">{p.unit}</span></span>
                        ) : <span className="text-[12.5px] text-subtle">Takip yok</span>}
                      </td>
                      <td className="px-4 py-3"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold ${p.on_sale ? "bg-ok-tint text-ok" : "bg-soft text-muted"}`}><span className={`size-1.5 rounded-full ${p.on_sale ? "bg-ok" : "bg-subtle"}`} aria-hidden="true" />{p.on_sale ? "Satışta" : "Kapalı"}</span></td>
                      <td className="px-4 py-3">
                        {admin && <span className="flex justify-end gap-1.5">
                          {p.track_stock && <Button icon={PackagePlus} onClick={() => setStockFor(p)} className="min-h-9 px-3 text-[13px]">Stok gir</Button>}
                          <button onClick={() => setEdit(p)} aria-label={`${p.name} düzenle`} className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-soft hover:text-ink"><Pencil size={16} /></button>
                        </span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <ProductEditor key={"e-" + (edit === "new" ? "new" : edit?.id ?? "none")} p={edit} onClose={() => setEdit(null)} />
      <StockModal key={"s-" + (stockFor?.id ?? "none")} p={stockFor} onClose={() => setStockFor(null)} />
    </>
  );
}

function ProductEditor({ p, onClose }: { p: Product | "new" | null; onClose: () => void }) {
  const cur = p && p !== "new" ? p : null;
  const [v, setV] = useState({
    name: cur?.name ?? "", category: cur?.category ?? "bar", unit: cur?.unit ?? "adet",
    price: cur ? String(cur.price) : "", member_price: cur?.member_price != null ? String(cur.member_price) : "", cost: cur?.cost != null ? String(cur.cost) : "",
    on_sale: cur?.on_sale ?? true, track_stock: cur?.track_stock ?? false, stock: cur?.stock != null ? String(cur.stock) : "0", min_stock: cur?.min_stock != null ? String(cur.min_stock) : "5",
  });
  const set = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV((o) => ({ ...o, [k]: x }));
  const [err, setErr] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const num = (s: string) => (s === "" ? null : Number(s.replace(",", ".")));
  const m = margin(num(v.price) ?? 0, num(v.cost));
  const profit = num(v.price) != null && num(v.cost) != null ? (num(v.price)! - num(v.cost)!) : null;

  const save = () => start(async () => {
    setErr(null);
    const r = await upsertProduct({ id: cur?.id, ...v });
    if ("error" in r) { setErr(r.error); return; }
    toast({ tone: "ok", text: r.ok }); router.refresh(); onClose();
  });
  const del = () => start(async () => { if (!cur) return; const r = await removeProduct(cur.id); toast({ tone: "ok", text: "ok" in r ? r.ok : r.error }); router.refresh(); onClose(); });

  return (
    <Modal open={!!p} onClose={onClose} size="lg" title={cur ? cur.name : "Yeni ürün"} sub={cur ? "Fiyat değişikliği adisyonda hemen geçerli olur." : "Adisyonda hemen satışa çıkar."} icon={<Coffee size={20} aria-hidden="true" />}
      footer={<>
        {cur && (confirmDel
          ? <span className="mr-auto flex items-center gap-2 text-[13px]"><span className="text-bad">{cur.used ? "Satıştan kaldırılsın mı?" : "Silinsin mi?"}</span><Button variant="danger" onClick={del} disabled={pending} className="min-h-9">Evet</Button><Button onClick={() => setConfirmDel(false)} className="min-h-9">Hayır</Button></span>
          : <Button variant="danger" onClick={() => setConfirmDel(true)} className="mr-auto">{cur.used ? "Satıştan kaldır" : "Ürünü sil"}</Button>)}
        <Button onClick={onClose}>Vazgeç</Button>
        <Button variant="primary" onClick={save} disabled={pending || v.name.trim().length < 2 || v.price === ""} className="min-w-32">{pending ? "Kaydediliyor…" : cur ? "Kaydet" : "Ürünü ekle"}</Button>
      </>}>
      <div className="flex flex-col gap-6">
        <Section n={1} title="Ürün">
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Ürün adı<input value={v.name} onChange={(e) => set("name", e.target.value)} data-autofocus placeholder="Örn. Latte, Su 0,5 L, A4 fotokopi" className={inputCls + " min-h-11 text-[15px]"} /></label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {Object.entries(CATEGORY).map(([k, l]) => { const c = CAT_ICON[k] ?? CAT_ICON.diger; return (
              <button key={k} type="button" onClick={() => set("category", k)} aria-pressed={v.category === k} className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-[13px] font-semibold transition ${v.category === k ? "border-brand bg-brand-tint/50" : "border-line bg-white hover:border-[#CBD5FF]"}`}>
                <span className={`flex size-8 items-center justify-center rounded-lg ${c.tone}`}><c.i size={16} aria-hidden="true" /></span>{l}
              </button>
            ); })}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold"><span className="mr-1">Birim</span>{UNITS.map((u) => <Chip key={u} on={v.unit === u} onClick={() => set("unit", u)}>{u}</Chip>)}</div>
        </Section>

        <Section n={2} title="Fiyat ve kâr">
          <div className="grid gap-3 sm:grid-cols-3">
            <Money label="Satış fiyatı" value={v.price} onChange={(x) => set("price", x)} big />
            <Money label="Üye fiyatı" hint="Boşsa herkese aynı" value={v.member_price} onChange={(x) => set("member_price", x)} />
            <Money label="Maliyet" hint="Kâr raporu için" value={v.cost} onChange={(x) => set("cost", x)} />
          </div>
          {profit != null && (
            <div className={`flex items-center justify-between rounded-xl px-4 py-3 text-[14px] font-semibold ${m != null && m < 30 ? "bg-warn-tint text-warn" : "bg-ok-tint text-ok"}`}>
              <span>Satış başına kâr {tl(profit)}</span><span>Marj %{m}</span>
            </div>
          )}
        </Section>

        <Section n={3} title="Stok ve satış">
          <div className="flex flex-col divide-y divide-soft rounded-xl border border-line bg-white px-4 py-1">
            <Switch checked={v.on_sale} onChange={(x) => set("on_sale", x)} label="Satışta" sub="Kapalıysa adisyonda görünmez." />
            <Switch checked={v.track_stock} onChange={(x) => set("track_stock", x)} label="Stok takibi" sub="Satışta stok düşer, iptalde geri eklenir; azalınca uyarı verir." />
          </div>
          {v.track_stock && (
            <div className="grid gap-3 sm:grid-cols-2">
              {!cur && <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Başlangıç stoku<Stepper name="stock" value={Number(v.stock) || 0} onChange={(x) => set("stock", String(x))} max={99999} suffix={v.unit} /></label>}
              {cur && <div className="flex flex-col gap-1.5 text-[13px] font-semibold">Mevcut stok<span className="tnum flex h-11 items-center rounded-xl bg-soft px-3.5 text-[15px]">{cur.stock ?? 0} {v.unit}</span><span className="text-[12px] font-normal text-subtle">Değiştirmek için listede &quot;Stok gir&quot; ya da Stok sayfası</span></div>}
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Uyarı eşiği<Stepper name="min" value={Number(v.min_stock) || 0} onChange={(x) => set("min_stock", String(x))} max={9999} suffix={v.unit} /></label>
            </div>
          )}
        </Section>
        {err && <Alert tone="error">{err}</Alert>}
      </div>
    </Modal>
  );
}

function StockModal({ p, onClose }: { p: Product | null; onClose: () => void }) {
  const [qty, setQty] = useState(10);
  const [unitCost, setUnitCost] = useState(p?.cost != null ? String(p.cost) : "");
  const [asExpense, setAsExpense] = useState(true);
  const [method, setMethod] = useState("cash");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  if (!p) return null;
  const total = unitCost ? Math.round(qty * Number(unitCost.replace(",", ".")) * 100) / 100 : null;
  const save = () => start(async () => {
    const r = await addStock({ id: p.id, qty, unit_cost: unitCost, as_expense: asExpense && !!unitCost, method });
    if ("error" in r) { setErr(r.error); return; }
    toast({ tone: "ok", text: `${p.name}: +${qty} ${p.unit} stoğa girdi.` }); router.refresh(); onClose();
  });
  return (
    <Modal open onClose={onClose} size="sm" title="Stok girişi" sub={`${p.name} · şu an ${p.stock ?? 0} ${p.unit}`} icon={<PackagePlus size={20} aria-hidden="true" />}
      footer={<><Button onClick={onClose}>Vazgeç</Button><Button variant="primary" onClick={save} disabled={pending || qty <= 0}>{pending ? "Kaydediliyor…" : `+${qty} ${p.unit} ekle`}</Button></>}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5 text-[13px] font-semibold">Gelen adet
          <div className="flex flex-wrap gap-1.5">{[6, 12, 24, 50, 100].map((x) => <Chip key={x} on={qty === x} onClick={() => setQty(x)}>{x}</Chip>)}</div>
          <Stepper name="qty" value={qty} onChange={setQty} min={1} max={99999} suffix={p.unit} />
        </div>
        <Money label="Birim maliyet" hint={total != null ? `Toplam ${tl(total)}` : "İsteğe bağlı"} value={unitCost} onChange={setUnitCost} />
        {unitCost && (
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-white px-4 py-2">
            <Switch checked={asExpense} onChange={setAsExpense} label="Gider olarak da yaz" sub="Kâr-zarara tedarik gideri olarak işlenir." />
            {asExpense && <div className="grid grid-cols-3 gap-1 rounded-xl bg-soft p-1 pb-1">{([["cash", "Nakit"], ["card", "Kart"], ["transfer", "Havale"]] as const).map(([k, l]) => <button type="button" key={k} onClick={() => setMethod(k)} aria-pressed={method === k} className={`min-h-9 rounded-lg text-[13.5px] font-semibold ${method === k ? "bg-white shadow-card" : "text-muted"}`}>{l}</button>)}</div>}
          </div>
        )}
        {err && <Alert tone="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
