import { TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { currentStaff } from "@/lib/auth";
import { Card, CardTitle, Delta, Empty, PageHeader, Segmented } from "@/components/ui";
import { EXPENSE, FIXED, SOURCE, lastMonths, monthRange } from "@/lib/ops";
import { tl, todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";
type Sum = { by_source: Record<string, { sum: number; n: number }>; total: number };

export default async function KarZarar({ searchParams }: { searchParams: Promise<{ ay?: string }> }) {
  const today = todayISO();
  const { ay = today.slice(0, 7) } = await searchParams;
  const me = await currentStaff();
  if (me?.role !== "admin") return (<><PageHeader title="Kâr-zarar" /><Empty icon={TrendingUp} title="Bu bölüm yöneticiye açık" /></>);
  const supabase = await createClient();
  const months = lastMonths(6, today).reverse();
  const data = await Promise.all(months.map(async (m) => {
    const r = monthRange(m);
    const [{ data: inc }, { data: exp }, { data: items }, active] = await Promise.all([
      supabase.rpc("cash_summary", { p_from: r.from, p_to: r.to }),
      supabase.from("expenses").select("category, amount, recurring").gte("paid_on", r.first).lt("paid_on", r.next),
      supabase.from("sale_items").select("qty, products(cost), sales!inner(created_at, status)").gte("sales.created_at", r.from).lt("sales.created_at", r.to).eq("sales.status", "completed").limit(20000),
      supabase.from("memberships").select("member_id", { count: "exact", head: true }).lte("starts_on", r.next).gte("ends_on", r.first).neq("status", "refunded").not("member_id", "is", null),
    ]);
    const s = (inc ?? { by_source: {}, total: 0 }) as Sum;
    const byCat = new Map<string, number>(); for (const e of exp ?? []) byCat.set(e.category, (byCat.get(e.category) ?? 0) + Number(e.amount));
    const expTotal = [...byCat.values()].reduce((a, b) => a + b, 0);
    const fixed = (exp ?? []).filter((e) => FIXED.includes(e.category) || e.recurring).reduce((a, e) => a + Number(e.amount), 0);
    const cogs = (items ?? []).reduce((a, i) => a + Number(i.qty) * Number((i.products as unknown as { cost: number | null } | null)?.cost ?? 0), 0);
    return { m, label: r.label, s, income: Number(s.total), byCat, expTotal, fixed, cogs, net: Number(s.total) - expTotal, active: active.count ?? 0 };
  }));
  const cur = data.find((d) => d.m === ay) ?? data[data.length - 1];
  const prev = data[data.indexOf(cur) - 1];
  const memberIncome = Number(cur.s.by_source.paket?.sum ?? 0) + Number(cur.s.by_source.taksit?.sum ?? 0);
  const otherIncome = cur.income - memberIncome;
  const breakEven = Math.max(0, Math.ceil((cur.expTotal - otherIncome) / 5000));
  const margin = cur.income ? Math.round((cur.net / cur.income) * 100) : 0;
  const maxBar = Math.max(1, ...data.map((d) => Math.max(d.income, d.expTotal)));
  const pct = (a: number, b?: number) => (b ? Math.round(((a - b) / Math.abs(b)) * 100) : 0);

  return (
    <>
      <PageHeader title="Kâr-zarar" sub={`${cur.label} · nakit esaslı (tahsil edilen − ödenen)`} actions={<Segmented active={cur.m} items={data.map((d) => ({ key: d.m, label: d.label.split(" ")[0], href: `/kar-zarar?ay=${d.m}` }))} />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Gelir", cur.income, prev?.income], ["Gider", cur.expTotal, prev?.expTotal], ["Net sonuç", cur.net, prev?.net]].map(([l, v, p]) => (
          <Card key={l as string} className="gap-2"><span className="text-[13.5px] font-medium text-muted">{l as string}</span><span className={`tnum text-[28px] font-semibold tracking-tight ${l === "Net sonuç" ? (Number(v) >= 0 ? "text-ok" : "text-bad") : ""}`}>{tl(v as number)}</span><span className="flex items-center gap-2 text-[13px] text-muted"><Delta value={pct(v as number, p as number)} suffix="%" />önceki aya göre</span></Card>
        ))}
        <Card className="gap-2"><span className="text-[13.5px] font-medium text-muted">Başabaş</span><span className="tnum text-[28px] font-semibold tracking-tight">{breakEven} üye</span><span className="text-[13px] text-muted">Bu ayın giderini karşılamak için gereken aylık üye eşdeğeri (5.000 ₺) · kâr marjı %{margin}</span></Card>
      </div>

      <Card>
        <CardTitle sub="Son 6 ay · mavi gelir, gri gider">Aylık gidişat</CardTitle>
        <div className="flex h-52 items-end gap-4" role="img" aria-label="Son 6 ay gelir ve gider">
          {data.map((d) => (
            <a key={d.m} href={`/kar-zarar?ay=${d.m}`} className={`flex flex-1 flex-col items-center gap-2 rounded-lg p-1 ${d.m === cur.m ? "bg-brand-tint/40" : ""}`}>
              <div className="flex h-40 w-full items-end justify-center gap-1">
                <div className="w-1/3 rounded-t bg-brand" style={{ height: `${(d.income / maxBar) * 100}%`, minHeight: 2 }} title={`Gelir ${tl(d.income)}`} />
                <div className="w-1/3 rounded-t bg-[#C9CBD3]" style={{ height: `${(d.expTotal / maxBar) * 100}%`, minHeight: 2 }} title={`Gider ${tl(d.expTotal)}`} />
              </div>
              <span className="text-[12px] font-semibold text-muted">{d.label.split(" ")[0]}</span>
              <span className={`tnum text-[12px] font-semibold ${d.net >= 0 ? "text-ok" : "text-bad"}`}>{d.net >= 0 ? "+" : ""}{tl(d.net)}</span>
            </a>
          ))}
        </div>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle sub="Tahsil edilen tutarlar">Gelir tablosu</CardTitle>
          <table className="w-full text-[14.5px]"><tbody>
            {Object.entries(SOURCE).map(([k, l]) => <tr key={k}><td className="border-b border-soft py-2">{l}</td><td className="tnum border-b border-soft py-2 text-right text-muted">{cur.s.by_source[k]?.n ?? 0}</td><td className={`tnum border-b border-soft py-2 text-right font-semibold ${k === "iade" ? "text-bad" : ""}`}>{tl(cur.s.by_source[k]?.sum ?? 0)}</td></tr>)}
            <tr><td className="pt-3 font-semibold">Toplam gelir</td><td /><td className="tnum pt-3 text-right text-[17px] font-semibold">{tl(cur.income)}</td></tr>
          </tbody></table>
          <div className="rounded-xl bg-[#FAFAF8] p-3.5 text-[13px] text-muted">Adisyon brüt kârı ≈ <b className="text-ink">{tl(Number(cur.s.by_source.adisyon?.sum ?? 0) - cur.cogs)}</b> (satılan malın maliyeti {tl(cur.cogs)}; ürün maliyeti stok girişinden alınır). Bu ay dönemde aktif üyelik: {cur.active}.</div>
        </Card>
        <Card>
          <CardTitle sub={`Sabit ${tl(cur.fixed)} · değişken ${tl(cur.expTotal - cur.fixed)}`}>Gider tablosu</CardTitle>
          <table className="w-full text-[14.5px]"><tbody>
            {[...cur.byCat].sort((a, b) => b[1] - a[1]).map(([k, v]) => <tr key={k}><td className="border-b border-soft py-2">{EXPENSE[k]}</td><td className="tnum border-b border-soft py-2 text-right text-muted">%{cur.expTotal ? Math.round((v / cur.expTotal) * 100) : 0}</td><td className="tnum border-b border-soft py-2 text-right font-semibold">{tl(v)}</td></tr>)}
            {!cur.byCat.size && <tr><td className="py-3 text-muted" colSpan={3}>Bu ay gider girilmemiş. <a href={`/giderler?ay=${cur.m}`} className="font-semibold text-brand">Giderler</a> sayfasından ekleyin.</td></tr>}
            <tr><td className="pt-3 font-semibold">Toplam gider</td><td /><td className="tnum pt-3 text-right text-[17px] font-semibold">{tl(cur.expTotal)}</td></tr>
          </tbody></table>
        </Card>
      </div>
      <p className="text-[12.5px] text-subtle">Rapor nakit esaslıdır: yıllık paketin tamamı satıldığı ay gelir yazılır. Vergi ve amortisman dahil değildir; resmi kâr-zarar için muhasebecinizin tablosunu esas alın.</p>
    </>
  );
}
