import { Banknote, CreditCard, Landmark, Printer, Vault } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, Empty, PageHeader, td, th } from "@/components/ui";
import { SOURCE } from "@/lib/ops";
import { date, time, tl } from "@/lib/format";
import { CloseShiftForm, OpenShiftForm } from "./forms";
import { PrintButton } from "@/components/print-button";

export const dynamic = "force-dynamic";
type Summary = { by_method: Record<string, number>; by_source: Record<string, { sum: number; n: number }>; total: number; voided: number; visits: number };

export default async function GunSonu() {
  const supabase = await createClient();
  const [{ data: openShift }, { data: history }] = await Promise.all([
    supabase.from("cash_shifts").select("id, opened_at, opening_cash, staff:staff!cash_shifts_opened_by_fkey(full_name)").is("closed_at", null).maybeSingle(),
    supabase.from("cash_shifts").select("id, opened_at, closed_at, opening_cash, counted_cash, expected_cash, summary, note, closer:staff!cash_shifts_closed_by_fkey(full_name)").not("closed_at", "is", null).order("closed_at", { ascending: false }).limit(20),
  ]);
  const { data: live } = openShift ? await supabase.rpc("cash_summary", { p_from: openShift.opened_at, p_to: new Date().toISOString() }) : { data: null };
  const sum = live as Summary | null;
  const cash = Number(sum?.by_method?.cash ?? 0);
  const expected = Number(openShift?.opening_cash ?? 0) + cash;
  const M = [{ k: "cash", l: "Nakit", i: Banknote }, { k: "card", l: "Kart (POS)", i: CreditCard }, { k: "transfer", l: "Havale", i: Landmark }];

  return (
    <>
      <PageHeader title="Gün sonu" sub="Kasa açılışı, canlı tahsilat özeti ve Z sayımı" actions={openShift ? <PrintButton /> : undefined} />
      {!openShift ? (
        <Card>
          <CardTitle icon={Vault} sub="Gün başında açılış nakdiyle kasayı açın; gün sonunda sayımla kapatın.">Kasa kapalı</CardTitle>
          <OpenShiftForm />
        </Card>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-3">
              {M.map(({ k, l, i: I }) => (
                <Card key={k} className="gap-2"><span className="flex items-center gap-2 text-[13px] font-medium text-muted"><I size={16} aria-hidden="true" />{l}</span><span className="tnum text-[26px] font-semibold tracking-tight">{tl(sum?.by_method?.[k] ?? 0)}</span></Card>
              ))}
            </div>
            <Card>
              <CardTitle sub={`Açılış ${date(openShift.opened_at, { day: "numeric", month: "long" })} ${time(openShift.opened_at)} · ${(openShift.staff as unknown as { full_name: string } | null)?.full_name ?? ""}`}>Tahsilat dökümü</CardTitle>
              <table className="w-full text-[14.5px]">
                <tbody>
                  {Object.entries(SOURCE).map(([k, l]) => {
                    const r = sum?.by_source?.[k];
                    return <tr className="group" key={k}><td className="border-b border-soft py-2.5">{l}</td><td className="tnum border-b border-soft py-2.5 text-right text-muted">{r?.n ?? 0} işlem</td><td className={`tnum border-b border-soft py-2.5 text-right font-semibold ${k === "iade" && r ? "text-bad" : ""}`}>{tl(r?.sum ?? 0)}</td></tr>;
                  })}
                  <tr className="group"><td className="pt-3 font-semibold">Toplam tahsilat</td><td /><td className="tnum pt-3 text-right text-[18px] font-semibold">{tl(sum?.total ?? 0)}</td></tr>
                </tbody>
              </table>
              <p className="text-[12.5px] text-subtle">Bugün {sum?.visits ?? 0} giriş okutuldu · {sum?.voided ?? 0} adisyon iptal edildi. Havaleli taksitli satışlar tahsil edildikçe &quot;Taksit tahsilatı&quot; satırına girer.</p>
            </Card>
          </div>
          <Card className="print:hidden">
            <CardTitle icon={Vault}>Nakit sayımı</CardTitle>
            {[["Açılış nakdi", tl(openShift.opening_cash)], ["Nakit tahsilat", tl(cash)], ["Kasada olması gereken", tl(expected)]].map(([k, v], i) => (
              <div key={k} className={`tnum flex justify-between text-[14.5px] ${i === 2 ? "border-t border-line pt-2.5 font-semibold" : ""}`}><span className={i === 2 ? "" : "text-muted"}>{k}</span><span>{v}</span></div>
            ))}
            <CloseShiftForm expected={expected} />
          </Card>
        </div>
      )}

      <Card pad={false} className="print:hidden">
        <div className="p-5 pb-0"><CardTitle>Geçmiş gün sonları</CardTitle></div>
        {history?.length ? (
          <div className="overflow-x-auto"><table className="w-full">
            <thead><tr className="group">{["TARİH", "AÇILIŞ–KAPANIŞ", "TOPLAM", "NAKİT", "KART", "HAVALE", "BEKLENEN", "SAYILAN", "FARK", "KAPATAN"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{history.map((h) => {
              const s = h.summary as Summary | null; const diff = Number(h.counted_cash ?? 0) - Number(h.expected_cash ?? 0);
              return (
                <tr className="group" key={h.id}>
                  <td className={td + " font-semibold"}>{date(h.closed_at, { day: "numeric", month: "short", weekday: "short" })}</td>
                  <td className={td + " tnum"}>{time(h.opened_at)}–{time(h.closed_at)}</td>
                  <td className={td + " tnum font-semibold"}>{tl(s?.total ?? 0)}</td>
                  {["cash", "card", "transfer"].map((k) => <td key={k} className={td + " tnum"}>{tl(s?.by_method?.[k] ?? 0)}</td>)}
                  <td className={td + " tnum"}>{tl(h.expected_cash)}</td>
                  <td className={td + " tnum"}>{tl(h.counted_cash)}</td>
                  <td className={td + " tnum font-semibold " + (diff === 0 ? "text-ok" : "text-bad")} title={h.note ?? undefined}>{diff > 0 ? "+" : ""}{tl(diff)}</td>
                  <td className={td}>{(h.closer as unknown as { full_name: string } | null)?.full_name}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        ) : <Empty icon={Printer} title="Henüz gün sonu alınmadı" />}
      </Card>
    </>
  );
}
