import { CalendarCheck2, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, Empty, PageHeader, Segmented, Stat, td, th } from "@/components/ui";
import { PayForm } from "@/components/pay-form";
import { waLink } from "@/lib/ops";
import { addDays, date, payLabel, tl, todayISO } from "@/lib/format";
import { MemberLink } from "@/components/quick";

export const dynamic = "force-dynamic";
type Row = { id: string; seq: number; due_on: string; amount: number; paid_at: string | null; paid_method: string | null; memberships: { id: string; installments: number; members: { id: string; full_name: string; phone: string; guardian_phone: string | null } | null; packages: { name: string } | null } | null };

export default async function Tahsilatlar({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  const { g = "bekleyen" } = await searchParams;
  const supabase = await createClient();
  const today = todayISO();
  const sel = "id, seq, due_on, amount, paid_at, paid_method, memberships(id, installments, members!memberships_member_id_fkey(id, full_name, phone, guardian_phone), packages(name))";
  const [{ data: open }, { data: paid }] = await Promise.all([
    supabase.from("payment_plans").select(sel).is("paid_at", null).order("due_on").limit(1000),
    supabase.from("payment_plans").select(sel).not("paid_at", "is", null).gte("paid_at", new Date(Date.now() - 30 * 864e5).toISOString()).order("paid_at", { ascending: false }).limit(300),
  ]);
  const rows = (open ?? []) as unknown as Row[];
  const overdue = rows.filter((r) => r.due_on < today);
  const week = rows.filter((r) => r.due_on >= today && r.due_on <= addDays(today, 7));
  const later = rows.filter((r) => r.due_on > addDays(today, 7));
  const sum = (a: Row[]) => a.reduce((s, r) => s + Number(r.amount), 0);
  const list = g === "gecikmis" ? overdue : g === "hafta" ? week : g === "odenen" ? ((paid ?? []) as unknown as Row[]) : rows;

  return (
    <>
      <PageHeader title="Tahsilatlar" sub="Havale ile taksitli satışların ödeme planı" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Gecikmiş" value={tl(sum(overdue))} sub={`${overdue.length} taksit`} tone="warn" icon={CalendarCheck2} />
        <Stat label="Bu hafta vadesi gelen" value={tl(sum(week))} sub={`${week.length} taksit`} icon={CalendarCheck2} />
        <Stat label="Toplam bekleyen" value={tl(sum(rows))} sub={`${rows.length} taksit`} tone="violet" icon={CalendarCheck2} />
        <Stat label="Son 30 günde tahsil edilen" value={tl(sum((paid ?? []) as unknown as Row[]))} sub={`${paid?.length ?? 0} taksit`} tone="ok" icon={CalendarCheck2} />
      </div>
      <Segmented active={g} items={[
        { key: "bekleyen", label: "Tümü", href: "/tahsilatlar", count: rows.length },
        { key: "gecikmis", label: "Gecikmiş", href: "/tahsilatlar?g=gecikmis", count: overdue.length },
        { key: "hafta", label: "Bu hafta", href: "/tahsilatlar?g=hafta", count: week.length },
        { key: "odenen", label: "Tahsil edilenler", href: "/tahsilatlar?g=odenen" },
      ]} />
      <Card pad={false}>
        {list.length ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="group">{["ÜYE", "PAKET", "TAKSİT", "VADE", "TUTAR", g === "odenen" ? "TAHSİLAT" : "", ""].map((h, i) => <th key={i} className={th}>{h}</th>)}</tr></thead>
              <tbody>{list.map((r) => {
                const m = r.memberships?.members; const late = !r.paid_at && r.due_on < today;
                const days = Math.round((new Date(today).getTime() - new Date(r.due_on).getTime()) / 864e5);
                const msg = `Merhaba ${m?.full_name.split(" ")[0] ?? ""}, Pusula ${r.memberships?.packages?.name ?? ""} paketinin ${r.seq}. taksiti (${tl(r.amount)}) ${date(r.due_on, { day: "numeric", month: "long" })} vadeliydi. Havaleyi yaptıysan dekontu bu numaraya gönderebilirsin. Teşekkürler!`;
                return (
                  <tr className="group" key={r.id}>
                    <td className={td}><MemberLink id={m?.id ?? ""} className="font-semibold hover:text-brand">{m?.full_name ?? "—"}</MemberLink></td>
                    <td className={td}>{r.memberships?.packages?.name}</td>
                    <td className={td + " tnum"}>{r.seq} / {r.memberships?.installments}</td>
                    <td className={td + " tnum"}>{date(r.due_on)}{late && <span className="ml-2 rounded-md bg-bad-tint px-1.5 py-0.5 text-[11.5px] font-semibold text-bad">{days} gün gecikti</span>}</td>
                    <td className={td + " tnum font-semibold"}>{tl(r.amount)}</td>
                    <td className={td + " text-[13px] text-muted"}>{r.paid_at ? `${date(r.paid_at)} · ${payLabel[r.paid_method ?? ""] ?? ""}` : ""}</td>
                    <td className={td + " text-right"}>
                      {!r.paid_at && <div className="flex items-center justify-end gap-2">
                        <a href={waLink(m?.guardian_phone || m?.phone, msg)} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[12.5px] font-semibold hover:bg-soft"><MessageCircle size={14} aria-hidden="true" />Hatırlat</a>
                        <PayForm id={r.id} />
                      </div>}
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : <Empty icon={CalendarCheck2} title="Burada kayıt yok">Havale ile taksitli satış yapıldığında ödeme planı burada izlenir. Kart taksitleri banka tarafından yönetildiği için listelenmez.</Empty>}
      </Card>
      <p className="text-[12.5px] text-subtle">7 günden fazla gecikmiş taksiti olan üye girişte uyarıyla karşılanır. Hatırlatma, 18 yaş altı üyelerde veli telefonuna gider.</p>
    </>
  );
}
