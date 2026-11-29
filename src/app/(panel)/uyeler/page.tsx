import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge, Card, LinkButton, PageHeader, inputCls } from "@/components/ui";
import { date, maskPhone } from "@/lib/format";

export const dynamic = "force-dynamic";
const FILTERS = [
  { key: "", label: "Tümü" },
  { key: "Aktif", label: "Aktif" },
  { key: "Bitiyor", label: "Bitiyor" },
  { key: "Donduruldu", label: "Donduruldu" },
  { key: "Süresi doldu", label: "Süresi doldu" },
  { key: "Aday", label: "Aday" },
];

export default async function Uyeler({ searchParams }: { searchParams: Promise<{ q?: string; durum?: string; s?: string }> }) {
  const { q = "", durum = "", s = "1" } = await searchParams;
  const page = Math.max(1, Number(s) || 1);
  const per = 25;
  const supabase = await createClient();
  let query = supabase.from("member_overview")
    .select("id, member_no, full_name, phone, exam, package_name, ends_on, last_visit_at, display_status", { count: "exact" })
    .order("full_name").range((page - 1) * per, page * per - 1);
  if (durum) query = query.eq("display_status", durum);
  if (q) {
    const digits = q.replace(/\D/g, "");
    query = digits.length >= 3 ? query.or(`phone.ilike.%${digits}%,member_no.eq.${Number(digits) || 0}`) : query.ilike("full_name", `%${q}%`);
  }
  const { data: rows, count } = await query;
  const href = (o: Record<string, string>) => "/uyeler?" + new URLSearchParams({ q, durum, ...o }).toString();

  return (
    <>
      <PageHeader title="Üyeler" sub={`${count ?? 0} kayıt`} actions={<LinkButton href="/uyeler/yeni" variant="primary">Yeni üye</LinkButton>} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link key={f.key} href={href({ durum: f.key, s: "1" })} aria-current={durum === f.key ? "true" : undefined}
              className={`flex min-h-10 items-center rounded-full border-[1.5px] px-3.5 text-sm font-semibold ${durum === f.key ? "border-night bg-night text-white" : "border-line bg-white"}`}>{f.label}</Link>
          ))}
        </div>
        <form className="min-w-64">
          <input type="hidden" name="durum" value={durum} />
          <label className="sr-only" htmlFor="q">Üye ara</label>
          <input id="q" name="q" defaultValue={q} placeholder="Ad, telefon ya da üye no" className={inputCls} />
        </form>
      </div>
      <Card className="p-2">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead><tr className="text-[12.5px] tracking-wide text-muted">
              {["NO", "AD SOYAD", "TELEFON", "SINAV", "PAKET", "BİTİŞ", "SON GİRİŞ", "DURUM"].map((h) => <th key={h} scope="col" className="whitespace-nowrap border-b-[1.5px] border-line px-3.5 py-3 font-semibold">{h}</th>)}
            </tr></thead>
            <tbody>
              {rows?.map((m) => (
                <tr key={m.id} className="text-[14.5px] hover:bg-paper">
                  <td className="border-b border-soft px-3.5 py-3 text-muted">{m.member_no}</td>
                  <td className="border-b border-soft px-3.5 py-3 font-semibold"><Link href={`/uyeler/${m.id}`}>{m.full_name}</Link></td>
                  <td className="whitespace-nowrap border-b border-soft px-3.5 py-3">{maskPhone(m.phone)}</td>
                  <td className="border-b border-soft px-3.5 py-3">{m.exam ?? "—"}</td>
                  <td className="border-b border-soft px-3.5 py-3">{m.package_name ?? "—"}</td>
                  <td className="whitespace-nowrap border-b border-soft px-3.5 py-3">{date(m.ends_on)}</td>
                  <td className="whitespace-nowrap border-b border-soft px-3.5 py-3">{date(m.last_visit_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="border-b border-soft px-3.5 py-3"><Badge>{m.display_status}</Badge></td>
                </tr>
              ))}
              {!rows?.length && <tr><td colSpan={8} className="px-3.5 py-8 text-center text-muted">Kayıt yok.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="flex items-center justify-between text-sm text-muted">
        <span>Sayfa {page} / {Math.max(1, Math.ceil((count ?? 0) / per))}</span>
        <div className="flex gap-2">
          {page > 1 && <Link className="rounded-lg border-[1.5px] border-line bg-white px-3 py-1.5 font-semibold text-ink" href={href({ s: String(page - 1) })}>Önceki</Link>}
          {page * per < (count ?? 0) && <Link className="rounded-lg border-[1.5px] border-line bg-white px-3 py-1.5 font-semibold text-ink" href={href({ s: String(page + 1) })}>Sonraki</Link>}
        </div>
      </div>
    </>
  );
}
