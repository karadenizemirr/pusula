import Link from "next/link";
import { Receipt } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, Empty, LinkButton, PageHeader, td, th } from "@/components/ui";
import { VoidForm } from "@/components/void-form";
import { dayStart } from "@/lib/ops";
import { payLabel, time, tl, todayISO } from "@/lib/format";
import { Pos } from "./pos";

export const dynamic = "force-dynamic";

export default async function Adisyon() {
  const supabase = await createClient();
  const [{ data: products }, { data: sales }] = await Promise.all([
    supabase.from("products").select("id, name, category, price, member_price, unit, track_stock, stock").eq("on_sale", true).order("category").order("sort"),
    supabase.from("sales").select("id, receipt_no, total, payment, status, created_at, members(full_name), sale_items(name, qty)").gte("created_at", dayStart(todayISO())).order("created_at", { ascending: false }),
  ]);
  const done = (sales ?? []).filter((s) => s.status === "completed");
  const sum = done.reduce((a, s) => a + Number(s.total), 0);
  return (
    <>
      <PageHeader title="Adisyon" sub="Bar, kırtasiye ve fotokopi satışları" actions={<LinkButton href="/satislar?tur=adisyon" icon={Receipt}>Tüm adisyonlar</LinkButton>} />
      <Pos products={(products ?? []).map((p) => ({ ...p, price: Number(p.price), member_price: p.member_price == null ? null : Number(p.member_price) }))} />
      <Card pad={false}>
        <div className="p-5 pb-0"><CardTitle sub={`${done.length} adisyon · ${tl(sum)}`}>Bugünkü adisyonlar</CardTitle></div>
        {sales?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="group">{["NO", "SAAT", "İÇERİK", "ÜYE", "ÖDEME", "TUTAR", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>{sales.map((s) => {
                const items = (s.sale_items as unknown as { name: string; qty: number }[]) ?? [];
                const v = s.status === "voided";
                return (
                  <tr key={s.id} className={`group ${v ? "text-subtle line-through decoration-1" : ""}`}>
                    <td className={td + " tnum font-semibold"}>#{s.receipt_no}</td>
                    <td className={td + " tnum"}>{time(s.created_at)}</td>
                    <td className={td + " max-w-[320px] truncate"}>{items.map((i) => `${i.name}${Number(i.qty) > 1 ? ` ×${Number(i.qty)}` : ""}`).join(", ")}</td>
                    <td className={td}>{(s.members as unknown as { full_name: string } | null)?.full_name ?? "—"}</td>
                    <td className={td}>{payLabel[s.payment]}</td>
                    <td className={td + " tnum text-right font-semibold"}>{tl(s.total)}</td>
                    <td className={td + " text-right no-underline"}>{v ? <span className="text-[12.5px] font-semibold no-underline">İptal</span> : <VoidForm id={s.id} label={`Adisyon ${s.receipt_no}`} />}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : <Empty icon={Receipt} title="Bugün adisyon yok">İlk satışta burada listelenir. <Link href="/gun-sonu" className="font-semibold text-brand">Gün sonu</Link> özetine de yansır.</Empty>}
      </Card>
    </>
  );
}
