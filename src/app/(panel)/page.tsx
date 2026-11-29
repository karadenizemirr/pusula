import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getOccupancy, recentVisits } from "@/lib/data";
import { Bar, Card, CardTitle, LinkButton, PageHeader } from "@/components/ui";
import { VisitList } from "@/components/visit-list";
import { date, todayISO, addDays } from "@/lib/format";
import { decideFreeze } from "./uyeler/actions";

export const dynamic = "force-dynamic";

export default async function Bugun() {
  const supabase = await createClient();
  const today = todayISO();
  const startOfDay = new Date(today + "T00:00:00+03:00").toISOString();
  const [occ, visits, entries, sales, active, ending, freezeReqs, runs] = await Promise.all([
    getOccupancy(),
    recentVisits(6),
    supabase.from("visits").select("id", { count: "exact", head: true }).gte("checked_in_at", startOfDay),
    supabase.from("memberships").select("id, packages(name)").gte("created_at", startOfDay),
    supabase.from("member_overview").select("id", { count: "exact", head: true }).in("display_status", ["Aktif", "Bitiyor"]),
    supabase.from("member_overview").select("id, full_name, package_name, ends_on, days_left, phone").eq("display_status", "Bitiyor").lte("ends_on", addDays(today, 3)).order("ends_on"),
    supabase.from("freezes").select("id, starts_on, ends_on, memberships(members(full_name))").eq("status", "requested"),
    supabase.from("checklist_runs").select("kind, items").eq("run_date", today),
  ]);
  const saleNames = (sales.data ?? []).map((s) => (s.packages as unknown as { name: string } | null)?.name).filter(Boolean);

  return (
    <>
      <PageHeader title="Bugün" sub={date(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        actions={<><LinkButton href="/uyeler/yeni">Yeni üye</LinkButton><LinkButton href="/kasa" variant="primary">QR okut</LinkButton></>} />

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        <Card>
          <span className="text-[13.5px] font-medium text-muted">Şu an içeride</span>
          <span className="font-display text-3xl font-bold">{occ.inside} / {occ.total}</span>
          <span className="text-[13.5px] text-muted">%{occ.pct} dolu</span>
          <div className="flex justify-between text-[13px]"><span>Odak Salonu</span><b>{occ.odak} / {occ.capacity.odak}</b></div>
          <Bar pct={(occ.odak / occ.capacity.odak) * 100} />
          <div className="flex justify-between text-[13px]"><span>Meydan</span><b>{occ.meydan} / {occ.capacity.meydan}</b></div>
          <Bar pct={(occ.meydan / occ.capacity.meydan) * 100} light />
        </Card>
        <Card><span className="text-[13.5px] font-medium text-muted">Bugünkü giriş</span><span className="font-display text-3xl font-bold">{entries.count ?? 0}</span></Card>
        <Card><span className="text-[13.5px] font-medium text-muted">Bugün satılan</span><span className="font-display text-3xl font-bold">{saleNames.length} satış</span><span className="text-[13.5px] text-muted">{saleNames.join(" · ") || "Henüz satış yok"}</span></Card>
        <Card><span className="text-[13.5px] font-medium text-muted">Aktif üye</span><span className="font-display text-3xl font-bold">{active.count ?? 0}</span><span className="text-[13.5px] text-muted">3 gün içinde bitecek: {ending.data?.length ?? 0}</span></Card>
      </div>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        <Card>
          <CardTitle>Yapılacaklar</CardTitle>
          {(["opening", "closing"] as const).map((k) => {
            const items = (runs.data?.find((r) => r.kind === k)?.items as { done: boolean }[] | undefined) ?? [];
            const done = items.filter((i) => i.done).length, total = k === "opening" ? 7 : 6;
            return (
              <div key={k} className="flex items-center justify-between gap-3 border-b border-soft py-2.5">
                <div className="flex flex-col"><span className="font-semibold">{k === "opening" ? "Açılış" : "Kapanış"} kontrol listesi</span><span className="text-[13.5px] text-muted">{done} / {total} tamamlandı</span></div>
                <Link href="/kontrol" className="rounded-lg border-[1.5px] border-line px-3 py-1.5 text-[13.5px] font-semibold">Listeyi aç</Link>
              </div>
            );
          })}
          {ending.data?.map((m) => (
            <div key={m.id} className="flex items-center justify-between gap-3 border-b border-soft py-2.5">
              <div className="flex flex-col"><Link href={`/uyeler/${m.id}`} className="font-semibold">{m.full_name}</Link>
                <span className="text-[13.5px] text-muted">{m.package_name} · {m.days_left === 0 ? "Bugün bitiyor" : `${m.days_left} gün sonra bitiyor`}</span></div>
              <a className="rounded-lg border-[1.5px] border-line px-3 py-1.5 text-[13.5px] font-semibold" target="_blank" rel="noreferrer"
                href={`https://wa.me/90${m.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`Merhaba ${m.full_name.split(" ")[0]}, Pusula üyeliğin ${date(m.ends_on, { day: "numeric", month: "long" })} tarihinde bitiyor. Yenilemek için kasaya uğrayabilirsin.`)}`}>WhatsApp gönder</a>
            </div>
          ))}
          {freezeReqs.data?.map((f) => (
            <div key={f.id} className="flex items-center justify-between gap-3 border-b border-soft py-2.5">
              <div className="flex flex-col"><span className="font-semibold">{(f.memberships as unknown as { members: { full_name: string } })?.members?.full_name}</span>
                <span className="text-[13.5px] text-muted">Dondurma talebi · {date(f.starts_on)} – {date(f.ends_on)}</span></div>
              <div className="flex gap-2">
                {(["reject", "approve"] as const).map((d) => (
                  <form key={d} action={decideFreeze}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="decision" value={d} />
                    <button className={`rounded-lg border-[1.5px] px-3 py-1.5 text-[13.5px] font-semibold ${d === "approve" ? "border-brand bg-brand text-white" : "border-line"}`}>{d === "approve" ? "Onayla" : "Reddet"}</button></form>
                ))}
              </div>
            </div>
          ))}
        </Card>
        <Card><CardTitle right={<Link href="/kasa" className="text-sm font-semibold text-brand">Kasaya git</Link>}>Son hareketler</CardTitle><VisitList visits={visits} /></Card>
      </div>
    </>
  );
}
