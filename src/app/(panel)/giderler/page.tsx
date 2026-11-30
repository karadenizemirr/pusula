import { Calculator, Copy, Plus, Repeat, Trash, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { currentStaff } from "@/lib/auth";
import { Button, Card, CardTitle, Empty, PageHeader, Segmented, Stat, td, th } from "@/components/ui";
import { EXPENSE, FIXED, lastMonths, monthRange, perms, waLink } from "@/lib/ops";
import { date, payLabel, tl, todayISO } from "@/lib/format";
import { copyRecurring, deleteExpense } from "./actions";
import { ExpenseForm, SupplierForm } from "./forms";

export const dynamic = "force-dynamic";

export default async function Giderler({ searchParams }: { searchParams: Promise<{ ay?: string; kat?: string }> }) {
  const today = todayISO();
  const { ay = today.slice(0, 7), kat = "" } = await searchParams;
  const r = monthRange(ay);
  const supabase = await createClient();
  const [me, p, { data: suppliers }] = await Promise.all([currentStaff(), perms(supabase), supabase.from("suppliers").select("id, name, category, phone, note").eq("active", true).order("name")]);
  const admin = me?.role === "admin";
  if (!admin) return (
    <>
      <PageHeader title="Giderler" sub="Gider listesi ve kâr-zarar yalnızca yöneticiye açık" />
      {p.expenses_add ? <Card><CardTitle icon={Plus}>Gider kaydet</CardTitle><ExpenseForm suppliers={suppliers ?? []} today={today} /></Card> : <Empty icon={Calculator} title="Bu bölüm yöneticiye açık" />}
    </>
  );
  let q = supabase.from("expenses").select("id, category, description, amount, paid_on, method, document_no, recurring, suppliers(name), staff:staff!expenses_created_by_fkey(full_name)").gte("paid_on", r.first).lt("paid_on", r.next).order("paid_on", { ascending: false });
  if (kat) q = q.eq("category", kat);
  const [{ data: rows }, { data: all }] = await Promise.all([q, supabase.from("expenses").select("category, amount, recurring").gte("paid_on", r.first).lt("paid_on", r.next)]);
  const total = (all ?? []).reduce((a, e) => a + Number(e.amount), 0);
  const fixed = (all ?? []).filter((e) => FIXED.includes(e.category) || e.recurring).reduce((a, e) => a + Number(e.amount), 0);
  const byCat = new Map<string, number>(); for (const e of all ?? []) byCat.set(e.category, (byCat.get(e.category) ?? 0) + Number(e.amount));
  const max = Math.max(1, ...byCat.values());
  const months = lastMonths(6, today);

  return (
    <>
      <PageHeader title="Giderler" sub={r.label} actions={<Segmented active={ay} items={months.map((m) => ({ key: m, label: monthRange(m).label.split(" ")[0], href: `/giderler?ay=${m}` }))} />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Toplam gider" value={tl(total)} sub={`${all?.length ?? 0} kayıt`} icon={Calculator} tone="warn" />
        <Stat label="Sabit giderler" value={tl(fixed)} sub="Kira, maaş, SGK, internet, muhasebe ve tekrarlayanlar" icon={Repeat} />
        <Stat label="Değişken giderler" value={tl(total - fixed)} sub="Tedarik, fatura, bakım, pazarlama" icon={Calculator} tone="violet" />
        <Stat label="Tedarikçi" value={suppliers?.length ?? 0} sub="Aktif tedarikçi" icon={Truck} tone="accent" />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card pad={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-0">
            <CardTitle sub={kat ? EXPENSE[kat] : "Tüm kategoriler"}>Gider kayıtları</CardTitle>
            <form action={copyRecurring}><input type="hidden" name="month" value={ay} /><Button icon={Copy} className="min-h-9">Geçen ayın sabit giderlerini kopyala</Button></form>
          </div>
          {rows?.length ? <div className="overflow-x-auto"><table className="w-full">
            <thead><tr>{["TARİH", "KATEGORİ", "AÇIKLAMA", "TEDARİKÇİ", "YÖNTEM", "TUTAR", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((e) => (
              <tr key={e.id}>
                <td className={td + " tnum whitespace-nowrap"}>{date(e.paid_on, { day: "numeric", month: "short" })}</td>
                <td className={td}><span className="rounded-md bg-soft px-2 py-0.5 text-[12.5px] font-semibold">{EXPENSE[e.category]}</span>{e.recurring && <Repeat size={13} className="ml-1.5 inline text-subtle" aria-label="Tekrarlayan" />}</td>
                <td className={td}>{e.description}{e.document_no && <span className="block text-[12px] text-subtle">Belge {e.document_no}</span>}</td>
                <td className={td + " text-muted"}>{(e.suppliers as unknown as { name: string } | null)?.name ?? "—"}</td>
                <td className={td}>{payLabel[e.method]}</td>
                <td className={td + " tnum text-right font-semibold"}>{tl(e.amount)}</td>
                <td className={td + " text-right"}><form action={deleteExpense}><input type="hidden" name="id" value={e.id} /><button aria-label="Gideri sil" className="rounded-lg p-1.5 text-subtle hover:bg-bad-tint hover:text-bad"><Trash size={15} /></button></form></td>
              </tr>))}</tbody>
          </table></div> : <Empty icon={Calculator} title="Bu ay gider kaydı yok">Kira ve maaş gibi sabit giderleri bir kez &quot;tekrarlayan&quot; olarak girin; sonraki aylarda tek tıkla kopyalayın.</Empty>}
        </Card>
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Kategori dağılımı</CardTitle>
            {[...byCat].sort((a, b) => b[1] - a[1]).map(([k, v]) => (
              <a key={k} href={`/giderler?ay=${ay}&kat=${kat === k ? "" : k}`} className={`flex flex-col gap-1.5 rounded-lg p-1 ${kat === k ? "bg-brand-tint/50" : "hover:bg-[#FAFAF8]"}`}>
                <div className="flex justify-between text-[14px]"><span>{EXPENSE[k]}</span><span className="tnum font-semibold">{tl(v)} <span className="font-normal text-muted">· %{Math.round((v / total) * 100)}</span></span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-brand" style={{ width: `${(v / max) * 100}%` }} /></div>
              </a>
            ))}
            {!byCat.size && <p className="text-[13.5px] text-muted">Kayıt yok.</p>}
          </Card>
          <Card><CardTitle icon={Plus}>Gider kaydet</CardTitle><ExpenseForm suppliers={suppliers ?? []} today={today} /></Card>
          <Card>
            <CardTitle icon={Truck}>Tedarikçiler</CardTitle>
            {suppliers?.map((x) => (
              <div key={x.id} className="flex items-center justify-between gap-3 border-b border-soft py-2 text-[14px] last:border-0">
                <span><b>{x.name}</b>{x.category && <span className="text-muted"> · {x.category}</span>}</span>
                {x.phone && <a href={waLink(x.phone)} target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-brand">WhatsApp</a>}
              </div>
            ))}
            <SupplierForm />
          </Card>
        </div>
      </div>
    </>
  );
}
