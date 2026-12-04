import { Calculator, Copy, Plus, Repeat, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { currentStaff } from "@/lib/auth";
import { Button, Card, CardTitle, Empty, PageHeader, Segmented, Stat, td, th } from "@/components/ui";
import { EXPENSE, FIXED, lastMonths, monthRange, perms, waLink } from "@/lib/ops";
import { date, payLabel, tl, todayISO } from "@/lib/format";
import { copyRecurring, deleteExpense, removeSupplier } from "./actions";
import { ConfirmButton } from "@/components/confirm-button";
import { ExpenseForm, SupplierForm } from "./forms";

export const dynamic = "force-dynamic";

export default async function Giderler({ searchParams }: { searchParams: Promise<{ ay?: string; kat?: string; duzenle?: string }> }) {
  const today = todayISO();
  const { ay = today.slice(0, 7), kat = "", duzenle } = await searchParams;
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
  const { data: editing } = duzenle ? await supabase.from("expenses").select("id, category, description, amount, paid_on, method, supplier_id, document_no, recurring").eq("id", duzenle).maybeSingle() : { data: null };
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
      {editing && <div id="duzenle"><Card><CardTitle right={<a href={`/giderler?ay=${ay}${kat ? `&kat=${kat}` : ""}`} className="text-[13px] font-semibold text-muted">Kapat</a>}>Gideri düzenle</CardTitle><ExpenseForm key={editing.id} e={{ ...editing, amount: Number(editing.amount) }} suppliers={suppliers ?? []} today={today} /></Card></div>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card pad={false}>
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-0">
            <CardTitle sub={kat ? EXPENSE[kat] : "Tüm kategoriler"}>Gider kayıtları</CardTitle>
            <form action={copyRecurring}><input type="hidden" name="month" value={ay} /><Button icon={Copy} className="min-h-9">Geçen ayın sabit giderlerini kopyala</Button></form>
          </div>
          {rows?.length ? <div className="overflow-x-auto"><table className="w-full">
            <thead><tr className="group">{["TARİH", "KATEGORİ", "AÇIKLAMA", "TEDARİKÇİ", "YÖNTEM", "TUTAR", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((e) => (
              <tr className="group" key={e.id}>
                <td className={td + " tnum whitespace-nowrap"}>{date(e.paid_on, { day: "numeric", month: "short" })}</td>
                <td className={td}><span className="rounded-md bg-soft px-2 py-0.5 text-[12.5px] font-semibold">{EXPENSE[e.category]}</span>{e.recurring && <Repeat size={13} className="ml-1.5 inline text-subtle" aria-label="Tekrarlayan" />}</td>
                <td className={td}>{e.description}{e.document_no && <span className="block text-[12px] text-subtle">Belge {e.document_no}</span>}</td>
                <td className={td + " text-muted"}>{(e.suppliers as unknown as { name: string } | null)?.name ?? "—"}</td>
                <td className={td}>{payLabel[e.method]}</td>
                <td className={td + " tnum text-right font-semibold"}>{tl(e.amount)}</td>
                <td className={td + " whitespace-nowrap text-right"}><a href={`/giderler?ay=${ay}${kat ? `&kat=${kat}` : ""}&duzenle=${e.id}#duzenle`} className="mr-1 rounded-lg px-2 py-1.5 text-[13px] font-semibold text-brand hover:bg-brand-tint">Düzenle</a><form action={deleteExpense} className="inline"><input type="hidden" name="id" value={e.id} /><ConfirmButton small message={`“${e.description}” (${tl(e.amount)}) silinsin mi?`}>Sil</ConfirmButton></form></td>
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
              <details key={x.id} className="group border-b border-soft py-2 text-[14px] last:border-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <span><b>{x.name}</b>{x.category && <span className="text-muted"> · {x.category}</span>}</span>
                  <span className="flex items-center gap-3">{x.phone && <a href={waLink(x.phone)} target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-brand">WhatsApp</a>}<span className="text-[13px] font-semibold text-muted">Düzenle</span></span>
                </summary>
                <div className="mt-3 flex flex-col gap-3 rounded-xl bg-[#FAFAF8] p-3">
                  <SupplierForm x={x} />
                  <form action={removeSupplier}><input type="hidden" name="id" value={x.id} /><ConfirmButton small message={`“${x.name}” tedarikçi listesinden kaldırılsın mı? Geçmiş kayıtlarda adı kalır.`}>Listeden kaldır</ConfirmButton></form>
                </div>
              </details>
            ))}
            <SupplierForm />
          </Card>
        </div>
      </div>
    </>
  );
}
