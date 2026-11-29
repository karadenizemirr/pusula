import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { addDays, date, tl, todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";
const RANGES = [{ d: 7, l: "Son 7 gün" }, { d: 30, l: "Son 30 gün" }, { d: 90, l: "Son 90 gün" }];
const WD = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 8);
const ist = (d: Date) => {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return { day: `${g("year")}-${g("month")}-${g("day")}`, hour: Number(g("hour")), wd: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(g("weekday")) };
};

type Sale = { id: string; member_id: string | null; total: number; refund_amount: number | null; status: string; created_at: string; starts_on: string; ends_on: string; packages: { name: string; code: string; kind: string } };

export default async function Raporlar({ searchParams }: { searchParams: Promise<{ gun?: string }> }) {
  const { gun } = await searchParams;
  const days = [7, 30, 90].includes(Number(gun)) ? Number(gun) : 30;
  const today = todayISO();
  const fromDay = addDays(today, -(days - 1));
  const from = new Date(`${fromDay}T00:00:00+03:00`).toISOString();
  const supabase = await createClient();
  const [{ data: salesRaw }, { data: visits }, { data: allMs }, { data: cap }, active, newMembers] = await Promise.all([
    supabase.from("memberships").select("id, member_id, total, refund_amount, status, created_at, starts_on, ends_on, packages(name, code, kind)").gte("created_at", from).limit(10000),
    supabase.from("visits").select("checked_in_at, checked_out_at, member_id").gte("checked_in_at", from).limit(20000),
    supabase.from("memberships").select("member_id, ends_on, starts_on, created_at, packages(code)").not("member_id", "is", null).in("status", ["active", "frozen", "expired"]).limit(20000),
    supabase.from("settings").select("value").eq("key", "capacity").maybeSingle(),
    supabase.from("member_overview").select("id", { count: "exact", head: true }).in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]),
    supabase.from("members").select("id", { count: "exact", head: true }).gte("created_at", from),
  ]);
  const sales = (salesRaw ?? []) as unknown as Sale[];
  const capacity = (cap?.value as { odak: number; meydan: number }) ?? { odak: 48, meydan: 24 };
  const totalCap = capacity.odak + capacity.meydan;

  // Gelir
  const byPkg = new Map<string, { n: number; sum: number }>();
  let revenue = 0, refunds = 0;
  for (const s of sales) {
    const r = byPkg.get(s.packages.name) ?? { n: 0, sum: 0 };
    r.n++; r.sum += Number(s.total); byPkg.set(s.packages.name, r);
    revenue += Number(s.total); refunds += Number(s.refund_amount ?? 0);
  }
  const singles = sales.filter((s) => s.packages.kind === "single_entry").length;

  // Girişler / gün ve doluluk ısı haritası
  const perDay = new Map<string, number>();
  const heat = Array.from({ length: 7 }, () => HOURS.map(() => 0));
  const wdCount = Array(7).fill(0);
  for (let i = 0; i < days; i++) { const d = addDays(fromDay, i); perDay.set(d, 0); wdCount[ist(new Date(d + "T12:00:00+03:00")).wd]++; }
  const now = Date.now();
  let eveningSum = 0;
  for (const v of visits ?? []) {
    const a = new Date(v.checked_in_at);
    const k = ist(a).day; perDay.set(k, (perDay.get(k) ?? 0) + 1);
    const end = v.checked_out_at ? new Date(v.checked_out_at).getTime() : Math.min(now, a.getTime() + 4 * 3600e3);
    for (let t = Math.floor(a.getTime() / 3600e3) * 3600e3; t < end; t += 3600e3) {
      const p = ist(new Date(t)); const hi = HOURS.indexOf(p.hour);
      if (hi >= 0) { heat[p.wd][hi]++; if (p.hour >= 18 && p.hour < 22) eveningSum++; }
    }
  }
  const heatAvg = heat.map((row, wd) => row.map((c) => (wdCount[wd] ? c / wdCount[wd] : 0)));
  const maxHeat = Math.max(1, ...heatAvg.flat());
  const eveningPct = Math.round((eveningSum / (days * 4 * totalCap)) * 100);
  const maxDay = Math.max(1, ...perDay.values());

  // Yenileme ve aylıktan yıllığa geçiş
  const ms = (allMs ?? []) as unknown as { member_id: string; ends_on: string; starts_on: string; created_at: string; packages: { code: string } }[];
  const ended = ms.filter((m) => ["aylik", "yillik", "hedef"].includes(m.packages.code) && m.ends_on >= fromDay && m.ends_on < today);
  const renewed = ended.filter((e) => ms.some((o) => o.member_id === e.member_id && o.starts_on > e.starts_on && ["aylik", "yillik", "hedef"].includes(o.packages.code)));
  const lost = ended.filter((e) => !renewed.includes(e));
  const upgrades = sales.filter((s) => ["yillik", "hedef"].includes(s.packages.code) && ms.some((o) => o.member_id === s.member_id && o.packages.code === "aylik" && o.created_at < s.created_at)).length;
  const { data: lostMembers } = lost.length
    ? await supabase.from("members").select("id, full_name, phone").in("id", [...new Set(lost.map((l) => l.member_id))].slice(0, 50))
    : { data: [] };

  const Kpi = ({ l, v, s }: { l: string; v: string; s?: string }) => (
    <Card><span className="text-[13.5px] font-medium text-muted">{l}</span><span className="font-display text-[26px] font-bold">{v}</span>{s && <span className="text-[13px] text-muted">{s}</span>}</Card>
  );

  return (
    <>
      <PageHeader title="Raporlar" sub={`${date(fromDay)} – ${date(today)}`}
        actions={RANGES.map((r) => <Link key={r.d} href={`/raporlar?gun=${r.d}`} aria-current={days === r.d ? "true" : undefined} className={`flex min-h-10 items-center rounded-full border-[1.5px] px-3.5 text-sm font-semibold ${days === r.d ? "border-night bg-night text-white" : "border-line bg-white"}`}>{r.l}</Link>)} />
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        <Kpi l="Panel satışları" v={tl(revenue - refunds)} s={refunds ? `İade: ${tl(refunds)}` : `${sales.length} satış`} />
        <Kpi l="Aktif üye" v={String(active.count ?? 0)} s={`Bu dönemde yeni kayıt: ${newMembers.count ?? 0}`} />
        <Kpi l="Günlük tek giriş" v={(singles / days).toFixed(1)} s={`Toplam ${singles} bilet`} />
        <Kpi l="Akşam doluluğu" v={`%${eveningPct}`} s="18.00–22.00 ortalaması · hedef %70" />
        <Kpi l="Yenileme oranı" v={ended.length ? `%${Math.round((renewed.length / ended.length) * 100)}` : "—"} s={`${ended.length} üyelik bitti, ${renewed.length} yenilendi`} />
        <Kpi l="Aylıktan yıllığa" v={String(upgrades)} s="Bu dönemde geçen üye" />
      </div>
      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        <Card>
          <CardTitle>Paket bazında satış</CardTitle>
          <table className="w-full text-left text-[14.5px]"><thead><tr className="text-[12.5px] text-muted"><th className="border-b-[1.5px] border-line py-2">PAKET</th><th className="border-b-[1.5px] border-line py-2 text-right">ADET</th><th className="border-b-[1.5px] border-line py-2 text-right">TUTAR</th></tr></thead>
            <tbody>{[...byPkg].sort((a, b) => b[1].sum - a[1].sum).map(([n, r]) => <tr key={n}><td className="border-b border-soft py-2">{n}</td><td className="border-b border-soft py-2 text-right">{r.n}</td><td className="border-b border-soft py-2 text-right font-semibold">{tl(r.sum)}</td></tr>)}
              {!byPkg.size && <tr><td colSpan={3} className="py-4 text-muted">Bu dönemde satış yok.</td></tr>}</tbody></table>
          <p className="text-[13px] text-muted">Bar ve kırtasiye satışları POS sisteminde; burada yalnızca panelden yapılan satışlar var.</p>
        </Card>
        <Card>
          <CardTitle>Günlük giriş</CardTitle>
          <div className="flex h-40 items-end gap-[3px]" role="img" aria-label="Günlük giriş sayıları">
            {[...perDay].map(([d, n]) => <div key={d} title={`${date(d, { day: "numeric", month: "short" })}: ${n}`} className="flex-1 rounded-t bg-brand" style={{ height: `${(n / maxDay) * 100}%`, minHeight: n ? 3 : 1, opacity: n ? 1 : 0.2 }} />)}
          </div>
          <div className="flex justify-between text-[12px] text-muted"><span>{date(fromDay, { day: "numeric", month: "short" })}</span><span>En yüksek: {maxDay}</span><span>{date(today, { day: "numeric", month: "short" })}</span></div>
        </Card>
      </div>
      <Card>
        <CardTitle right={<span className="text-[13px] text-muted">Saat başına ortalama kişi</span>}>Doluluk ısı haritası</CardTitle>
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-1 text-[12px]">
            <thead><tr><th />{HOURS.map((h) => <th key={h} scope="col" className="w-9 font-normal text-muted">{h}</th>)}</tr></thead>
            <tbody>{heatAvg.map((row, wd) => (
              <tr key={wd}><th scope="row" className="pr-2 text-left font-semibold">{WD[wd]}</th>
                {row.map((v, i) => <td key={i} title={`${WD[wd]} ${HOURS[i]}.00 · ${v.toFixed(1)} kişi`} className="h-8 w-9 rounded-md text-center" style={{ background: v ? `rgba(47,91,255,${0.12 + 0.88 * (v / maxHeat)})` : "#EFEDE7", color: v / maxHeat > 0.55 ? "#fff" : "#0D0F1A" }}>{v ? Math.round(v) : ""}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Card>
      <Card>
        <CardTitle>Yenilemeyenler · aranacaklar</CardTitle>
        {!lostMembers?.length && <p className="text-sm text-muted">Bu dönemde bitip yenilenmeyen üyelik yok.</p>}
        {lostMembers?.map((m) => (
          <div key={m.id} className="flex items-center justify-between border-b border-soft py-2 last:border-0">
            <Link href={`/uyeler/${m.id}`} className="font-semibold">{m.full_name}</Link>
            <a className="text-sm font-semibold text-brand" href={`https://wa.me/90${m.phone.slice(-10)}`} target="_blank" rel="noreferrer">WhatsApp</a>
          </div>
        ))}
      </Card>
    </>
  );
}
