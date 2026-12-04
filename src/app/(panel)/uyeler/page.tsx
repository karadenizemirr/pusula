import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Search, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Avatar, Badge, Card, Empty, LinkButton, PageHeader, Segmented, inputCls, td, th } from "@/components/ui";
import { date, initials, maskPhone } from "@/lib/format";
import { MemberLink, QuickTrigger } from "@/components/quick";

export const dynamic = "force-dynamic";
const FILTERS = ["", "Aktif", "Bitiyor", "Donduruldu", "Süresi doldu", "Aday"];

export default async function Uyeler({ searchParams }: { searchParams: Promise<{ q?: string; durum?: string; s?: string; sinav?: string }> }) {
  const { q = "", durum = "", s = "1", sinav = "" } = await searchParams;
  const page = Math.max(1, Number(s) || 1);
  const per = 25;
  const supabase = await createClient();
  let query = supabase.from("member_overview")
    .select("id, member_no, full_name, phone, exam, package_name, ends_on, days_left, last_visit_at, display_status", { count: "exact" })
    .order("full_name").range((page - 1) * per, page * per - 1);
  if (durum) query = query.eq("display_status", durum);
  if (sinav) query = query.eq("exam", sinav);
  if (q) {
    const digits = q.replace(/\D/g, "");
    query = digits.length >= 3 ? query.or(`phone.ilike.%${digits.slice(-10)}%,member_no.eq.${Number(digits) || 0}`) : query.ilike("full_name", `%${q}%`);
  }
  const [{ data: rows, count }, { data: all }] = await Promise.all([query, supabase.from("member_overview").select("display_status")]);
  const counts: Record<string, number> = { "": all?.length ?? 0 };
  for (const r of all ?? []) counts[r.display_status] = (counts[r.display_status] ?? 0) + 1;
  const href = (o: Record<string, string>) => "/uyeler?" + new URLSearchParams({ q, durum, sinav, ...o }).toString();
  const pages = Math.max(1, Math.ceil((count ?? 0) / per));

  return (
    <>
      <PageHeader title="Üyeler" sub={`${counts[""]} kayıt · ${counts["Aktif"] ?? 0} aktif`} actions={<><a href={`/uyeler/csv?durum=${encodeURIComponent(durum)}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-card hover:bg-soft"><Download size={16} aria-hidden="true" />CSV</a><LinkButton href="/on-kayitlar">Ön kayıtlar</LinkButton><QuickTrigger kind="new" variant="primary" icon="user">Yeni üye</QuickTrigger></>} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented active={durum} items={FILTERS.map((f) => ({ key: f, label: f || "Tümü", href: href({ durum: f, s: "1" }), count: counts[f] ?? 0 }))} />
        <form className="flex w-full max-w-md items-center gap-2" role="search">
          <input type="hidden" name="durum" value={durum} />
          <select name="sinav" defaultValue={sinav} aria-label="Sınav" className={inputCls + " w-32"}><option value="">Tüm sınavlar</option>{["YKS", "LGS", "KPSS", "ALES", "DGS", "Diğer"].map((e) => <option key={e}>{e}</option>)}</select>
          <div className="relative flex-1">
          <label className="sr-only" htmlFor="q">Üye ara</label>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <input id="q" name="q" defaultValue={q} placeholder="Ad, telefon ya da üye no" className={inputCls + " pl-9"} />
          </div>
          <button className="min-h-10 rounded-xl border border-line bg-white px-3 text-[13.5px] font-semibold shadow-card hover:bg-soft">Uygula</button>
        </form>
      </div>
      <Card pad={false} className="gap-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead><tr className="group">{["Üye", "Telefon", "Sınav", "Paket", "Bitiş", "Son giriş", "Durum"].map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {rows?.map((m) => (
                <tr key={m.id} className="group hover:bg-[#FAFAF8]">
                  <td className={td}>
                    <MemberLink id={m.id} className="flex items-center gap-3">
                      <Avatar text={initials(m.full_name)} size={34} tone={m.display_status === "Aday" ? "violet" : m.display_status === "Süresi doldu" ? "gray" : "blue"} />
                      <span className="flex flex-col leading-tight"><span className="font-semibold group-hover:text-brand">{m.full_name}</span><span className="tnum text-[12px] text-subtle">No {m.member_no}</span></span>
                    </MemberLink>
                  </td>
                  <td className={td + " tnum whitespace-nowrap text-muted"}>{maskPhone(m.phone)}</td>
                  <td className={td + " text-muted"}>{m.exam ?? "—"}</td>
                  <td className={td}>{m.package_name ?? <span className="text-subtle">—</span>}</td>
                  <td className={td + " tnum whitespace-nowrap"}>{m.ends_on ? <>{date(m.ends_on, { day: "numeric", month: "short" })}<span className="block text-[12px] text-subtle">{m.days_left} gün</span></> : <span className="text-subtle">—</span>}</td>
                  <td className={td + " tnum whitespace-nowrap text-muted"}>{m.last_visit_at ? date(m.last_visit_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                  <td className={td}><Badge>{m.display_status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows?.length && <Empty icon={Users} title={q || durum ? "Eşleşen üye yok" : "Henüz üye yok"}>{q || durum ? "Filtreyi ya da aramayı değiştirin." : "İlk üyeyi kaydederek başlayın."}</Empty>}
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[13px] text-muted">
          <span className="tnum">{count ? `${(page - 1) * per + 1}–${Math.min(page * per, count)} / ${count}` : "0 kayıt"}</span>
          <div className="flex items-center gap-1">
            {page > 1 ? <Link aria-label="Önceki sayfa" className="rounded-lg p-1.5 hover:bg-soft" href={href({ s: String(page - 1) })}><ChevronLeft size={18} /></Link> : <span className="p-1.5 opacity-30"><ChevronLeft size={18} /></span>}
            <span className="tnum px-2">{page} / {pages}</span>
            {page < pages ? <Link aria-label="Sonraki sayfa" className="rounded-lg p-1.5 hover:bg-soft" href={href({ s: String(page + 1) })}><ChevronRight size={18} /></Link> : <span className="p-1.5 opacity-30"><ChevronRight size={18} /></span>}
          </div>
        </div>
      </Card>
    </>
  );
}
