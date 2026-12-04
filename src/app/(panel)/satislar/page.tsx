import { Download, Receipt } from "lucide-react";
import { Alert, Badge, Card, Empty, PageHeader, Segmented, Stat, td, th } from "@/components/ui";
import { VoidForm } from "@/components/void-form";
import { loadJournal, rangeOf, RANGES } from "@/lib/journal";
import { date, payLabel, time, tl } from "@/lib/format";
import { MemberLink } from "@/components/quick";

export const dynamic = "force-dynamic";
const TABS = [{ k: "paket", l: "Paket satışları" }, { k: "adisyon", l: "Adisyonlar" }, { k: "iade", l: "İadeler" }];

export default async function Satislar({ searchParams }: { searchParams: Promise<{ tur?: string; aralik?: string }> }) {
  const { tur = "paket", aralik } = await searchParams;
  const r = rangeOf(aralik);
  const j = await loadJournal(r.from);
  const q = (t: string, a = r.k) => `/satislar?tur=${t}&aralik=${a}`;
  const pkgNet = j.pkg.reduce((s, x) => s + Number(x.total), 0);
  const adNet = j.ad.filter((x) => x.status === "completed").reduce((s, x) => s + Number(x.total), 0);
  const refund = j.refunds.reduce((s, x) => s + Number(x.refund_amount ?? 0), 0);

  return (
    <>
      <PageHeader title="Satışlar" sub={`${date(r.fromDay)} – ${date(r.today)}`}
        actions={<>
          <Segmented active={r.k} items={RANGES.map((x) => ({ key: x.k, label: x.l, href: q(tur, x.k) }))} />
          <a href={`/satislar/csv?tur=${tur}&aralik=${r.k}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-card hover:bg-soft"><Download size={16} aria-hidden="true" />CSV indir</a>
        </>} />
      {j.error && <Alert tone="error">{j.error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Paket satışları" value={tl(pkgNet)} sub={`${j.pkg.length} satış`} icon={Receipt} />
        <Stat label="Adisyon" value={tl(adNet)} sub={`${j.ad.filter((x) => x.status === "completed").length} adisyon`} icon={Receipt} tone="accent" />
        <Stat label="İadeler" value={tl(refund)} sub={`${j.refunds.length} iade`} icon={Receipt} tone="warn" />
        <Stat label="Net ciro" value={tl(pkgNet + adNet - refund)} sub="Satış anındaki tutarlar" icon={Receipt} tone="ok" />
      </div>
      <Segmented active={tur} items={TABS.map((t) => ({ key: t.k, label: t.l, href: q(t.k), count: t.k === "paket" ? j.pkg.length : t.k === "adisyon" ? j.ad.length : j.refunds.length }))} />
      <Card pad={false}>
        {tur === "adisyon" ? (
          j.ad.length ? <div className="overflow-x-auto"><table className="w-full">
            <thead><tr className="group">{["NO", "TARİH", "İÇERİK", "ÜYE", "ÖDEME", "KESEN", "TUTAR", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{j.ad.map((s) => (
              <tr key={s.id} className={`group ${s.status === "voided" ? "text-subtle" : ""}`}>
                <td className={td + " tnum font-semibold"}>#{s.receipt_no}</td>
                <td className={td + " tnum whitespace-nowrap"}>{date(s.created_at, { day: "numeric", month: "short" })} {time(s.created_at)}</td>
                <td className={td + " max-w-[300px] truncate"}>{s.sale_items.map((i) => `${i.name}${Number(i.qty) > 1 ? ` ×${Number(i.qty)}` : ""}`).join(", ")}</td>
                <td className={td}>{s.members ? <MemberLink id={s.members.id} className="hover:text-brand">{s.members.full_name}</MemberLink> : "—"}</td>
                <td className={td}>{payLabel[s.payment]}{s.pos_receipt_no ? ` · ${s.pos_receipt_no}` : ""}</td>
                <td className={td + " text-muted"}>{s.seller?.full_name}</td>
                <td className={td + " tnum text-right font-semibold"}>{s.status === "voided" ? <s>{tl(s.total)}</s> : tl(s.total)}</td>
                <td className={td + " text-right"}>{s.status === "voided" ? <span title={s.void_reason ?? ""} className="text-[12.5px] font-semibold">İptal: {s.void_reason}</span> : <VoidForm id={s.id} label={`Adisyon ${s.receipt_no}`} />}</td>
              </tr>))}</tbody>
          </table></div> : <Empty icon={Receipt} title="Bu aralıkta adisyon yok" />
        ) : (
          (tur === "iade" ? j.refunds : j.pkg).length ? <div className="overflow-x-auto"><table className="w-full">
            <thead><tr className="group">{(tur === "iade" ? ["İADE TARİHİ", "ÜYE", "PAKET", "SATIŞ", "İADE", "YÖNTEM", "NEDEN", "YAPAN"] : ["TARİH", "ÜYE", "PAKET", "DÖNEM", "İNDİRİM", "ÖDEME", "SATAN", "TUTAR", "DURUM"]).map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{(tur === "iade" ? j.refunds : j.pkg).map((s) => tur === "iade" ? (
              <tr className="group" key={s.id}>
                <td className={td + " tnum"}>{date(s.refunded_at)}</td>
                <td className={td}><MemberLink id={s.members?.id ?? ""} className="font-semibold hover:text-brand">{s.members?.full_name}</MemberLink></td>
                <td className={td}>{s.packages?.name}</td>
                <td className={td + " tnum"}>{tl(s.total)}</td>
                <td className={td + " tnum font-semibold text-bad"}>{tl(s.refund_amount)}</td>
                <td className={td}>{payLabel[s.refund_method ?? ""] ?? "—"}</td>
                <td className={td + " max-w-[240px] truncate"}>{s.refund_reason}</td>
                <td className={td + " text-muted"}>{s.seller?.full_name}</td>
              </tr>
            ) : (
              <tr className="group" key={s.id}>
                <td className={td + " tnum whitespace-nowrap"}>{date(s.created_at, { day: "numeric", month: "short" })} {time(s.created_at)}</td>
                <td className={td}>{s.members ? <MemberLink id={s.members.id} className="font-semibold hover:text-brand">{s.members.full_name}</MemberLink> : <span className="text-muted">Tek giriş</span>}</td>
                <td className={td}>{s.packages?.name}</td>
                <td className={td + " tnum whitespace-nowrap text-[13px]"}>{s.packages?.kind === "single_entry" ? "—" : `${date(s.starts_on, { day: "numeric", month: "short" })} – ${date(s.ends_on, { day: "numeric", month: "short", year: "2-digit" })}`}</td>
                <td className={td + " tnum"}>{Number(s.discount_pct) ? `%${Number(s.discount_pct)}` : "—"}</td>
                <td className={td}>{payLabel[s.payment]}{s.installments > 1 ? ` · ${s.installments} taksit` : ""}</td>
                <td className={td + " text-muted"}>{s.seller?.full_name}</td>
                <td className={td + " tnum text-right font-semibold"}>{tl(s.total)}</td>
                <td className={td}>{s.status === "refunded" ? <Badge>İptal</Badge> : s.ends_on < r.today ? <Badge>Süresi doldu</Badge> : <Badge>Aktif</Badge>}</td>
              </tr>
            ))}</tbody>
          </table></div> : <Empty icon={Receipt} title="Bu aralıkta kayıt yok" />
        )}
      </Card>
    </>
  );
}
