import { Boxes, PackagePlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, Empty, PageHeader, Stat, td, th } from "@/components/ui";
import { CATEGORY, dayStart } from "@/lib/ops";
import { addDays, date, time, tl, todayISO } from "@/lib/format";
import { setMinStock } from "./actions";
import { StockForms } from "./forms";

export const dynamic = "force-dynamic";
const KIND: Record<string, string> = { purchase: "Giriş", count: "Sayım farkı", waste: "Fire", return: "İade" };

export default async function Stok() {
  const supabase = await createClient();
  const from30 = dayStart(addDays(todayISO(), -29));
  const [{ data: products }, { data: suppliers }, { data: moves }, { data: sold }] = await Promise.all([
    supabase.from("products").select("id, name, category, stock, min_stock, cost, price, unit, on_sale").eq("track_stock", true).order("category").order("sort"),
    supabase.from("suppliers").select("id, name").eq("active", true).order("name"),
    supabase.from("stock_movements").select("id, kind, qty, unit_cost, note, created_at, products(name), suppliers(name), staff:staff!stock_movements_created_by_fkey(full_name)").order("created_at", { ascending: false }).limit(60),
    supabase.from("sale_items").select("product_id, qty, sales!inner(created_at, status)").gte("sales.created_at", from30).eq("sales.status", "completed").limit(20000),
  ]);
  const list = (products ?? []).map((p) => ({ ...p, cost: p.cost == null ? null : Number(p.cost) }));
  const sold30 = new Map<string, number>(); for (const s of sold ?? []) sold30.set(s.product_id, (sold30.get(s.product_id) ?? 0) + Number(s.qty));
  const low = list.filter((p) => (p.stock ?? 0) <= p.min_stock);
  const value = list.reduce((a, p) => a + (p.stock ?? 0) * (p.cost ?? 0), 0);

  return (
    <>
      <PageHeader title="Stok" sub="Atıştırmalık ve kırtasiye stoğu; satışta otomatik düşer" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Takipteki ürün" value={list.length} icon={Boxes} />
        <Stat label="Kritik seviyede" value={low.length} icon={Boxes} tone="warn" sub={low.slice(0, 3).map((p) => p.name).join(", ") || "Yok"} />
        <Stat label="Stok değeri (maliyet)" value={tl(Math.round(value))} icon={Boxes} tone="ok" sub="Son alış maliyetiyle" />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card pad={false}>
          <div className="p-5 pb-0"><CardTitle sub="Son 30 gün satışına göre kaç gün yeteceği">Stok durumu</CardTitle></div>
          {list.length ? <div className="overflow-x-auto"><table className="w-full">
            <thead><tr className="group">{["ÜRÜN", "STOK", "30 GÜN SATIŞ", "YETER", "MALİYET / FİYAT", "KRİTİK SEVİYE"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{list.map((p) => {
              const s30 = sold30.get(p.id) ?? 0; const daysLeft = s30 ? Math.floor(((p.stock ?? 0) / s30) * 30) : null; const crit = (p.stock ?? 0) <= p.min_stock;
              return (
                <tr className="group" key={p.id}>
                  <td className={td}><span className="font-semibold">{p.name}</span><span className="block text-[12px] text-subtle">{CATEGORY[p.category]}</span></td>
                  <td className={td + ` tnum font-semibold ${crit ? "text-bad" : ""}`}>{p.stock ?? 0} {p.unit}</td>
                  <td className={td + " tnum"}>{s30}</td>
                  <td className={td + " tnum"}>{daysLeft == null ? "—" : `${daysLeft} gün`}</td>
                  <td className={td + " tnum text-[13px]"}>{p.cost ? `${tl(p.cost)} / ${tl(p.price)}` : <span className="text-subtle">maliyet yok</span>}{p.cost ? <span className="block text-[12px] text-ok">marj %{Math.round(((Number(p.price) - p.cost) / Number(p.price)) * 100)}</span> : null}</td>
                  <td className={td}><form action={setMinStock} className="flex items-center gap-1.5"><input type="hidden" name="id" value={p.id} /><input name="min" defaultValue={p.min_stock} aria-label={`${p.name} kritik seviye`} className="h-8 w-16 rounded-lg border border-line px-2 text-[13px]" /><button className="h-8 rounded-lg border border-line px-2 text-[12px] font-semibold hover:bg-soft">Kaydet</button></form></td>
                </tr>
              );
            })}</tbody>
          </table></div> : <Empty icon={Boxes} title="Stok takibindeki ürün yok">Ürünler sayfasından ürün eklerken stok takibini açın.</Empty>}
        </Card>
        <Card><CardTitle icon={PackagePlus}>Stok işlemi</CardTitle>{list.length ? <StockForms products={list} suppliers={suppliers ?? []} /> : null}</Card>
      </div>
      <Card pad={false}>
        <div className="p-5 pb-0"><CardTitle sub="Giriş, sayım ve fire kayıtları (satışlar adisyonda)">Stok hareketleri</CardTitle></div>
        {moves?.length ? <div className="overflow-x-auto"><table className="w-full">
          <thead><tr className="group">{["TARİH", "ÜRÜN", "İŞLEM", "ADET", "BİRİM MALİYET", "TEDARİKÇİ", "AÇIKLAMA", "YAPAN"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{moves.map((m) => (
            <tr className="group" key={m.id}>
              <td className={td + " tnum whitespace-nowrap"}>{date(m.created_at, { day: "numeric", month: "short" })} {time(m.created_at)}</td>
              <td className={td}>{(m.products as unknown as { name: string } | null)?.name}</td>
              <td className={td}>{KIND[m.kind]}</td>
              <td className={td + ` tnum font-semibold ${m.qty < 0 ? "text-bad" : "text-ok"}`}>{m.qty > 0 ? "+" : ""}{m.qty}</td>
              <td className={td + " tnum"}>{m.unit_cost ? tl(m.unit_cost) : "—"}</td>
              <td className={td + " text-muted"}>{(m.suppliers as unknown as { name: string } | null)?.name ?? "—"}</td>
              <td className={td + " text-muted"}>{m.note ?? ""}</td>
              <td className={td + " text-muted"}>{(m.staff as unknown as { full_name: string } | null)?.full_name}</td>
            </tr>))}</tbody>
        </table></div> : <Empty icon={Boxes} title="Henüz stok hareketi yok" />}
      </Card>
    </>
  );
}
