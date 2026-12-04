import { createClient } from "@/lib/supabase/server";
import { Download } from "lucide-react";
import { Card, CardTitle, Delta, PageHeader, Segmented } from "@/components/ui";
import { CATEGORY, SOURCE, LEAD, perms } from "@/lib/ops";
import { addDays, date, tl, todayISO } from "@/lib/format";
import { MemberLink } from "@/components/quick";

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
  const [{ data: isAdm }, pr] = await Promise.all([supabase.rpc("is_admin"), perms(supabase)]);
  if (!isAdm && !pr.reports) return (<><PageHeader title="Raporlar" /><Card><p className="text-[14px] text-muted">Raporları görme yetkin yok. Yöneticiye danış.</p></Card></>);
  const [{ data: salesRaw }, { data: visits }, { data: allMs }, { data: cap }, active, newMembers] = await Promise.all([
    supabase.from("memberships").select("id, member_id, total, refund_amount, status, created_at, starts_on, ends_on, packages(name, code, kind)").gte("created_at", from).limit(10000),
    supabase.from("visits").select("checked_in_at, checked_out_at, member_id").gte("checked_in_at", from).limit(20000),
    supabase.from("memberships").select("member_id, ends_on, starts_on, created_at, packages(code)").not("member_id", "is", null).in("status", ["active", "frozen", "expired"]).limit(20000),
    supabase.from("settings").select("value").eq("key", "capacity").maybeSingle(),
    supabase.from("member_overview").select("id", { count: "exact", head: true }).in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]),
    supabase.from("members").select("id", { count: "exact", head: true }).gte("created_at", from),
  ]);
  const prevFrom = new Date(`${addDays(fromDay, -days)}T00:00:00+03:00`).toISOString();
  const [{ data: cur }, { data: prev }, { data: items }, { data: leadsRaw }, prevVisits] = await Promise.all([
    supabase.rpc("cash_summary", { p_from: from, p_to: new Date().toISOString() }),
    supabase.rpc("cash_summary", { p_from: prevFrom, p_to: from }),
    supabase.from("sale_items").select("name, category, qty, line_total, sales!inner(created_at, status)").gte("sales.created_at", from).eq("sales.status", "completed").limit(20000),
    supabase.from("leads").select("status, source, created_at").gte("created_at", from).limit(5000),
    supabase.from("visits").select("id", { count: "exact", head: true }).gte("checked_in_at", prevFrom).lt("checked_in_at", from),
  ]);
  type Sum = { by_method: Record<string, number>; by_source: Record<string, { sum: number; n: number }>; total: number };
  const cs = (cur ?? { by_method: {}, by_source: {}, total: 0 }) as Sum, ps = (prev ?? { by_method: {}, by_source: {}, total: 0 }) as Sum;
  const pctChange = (a: number, b: number) => (b ? Math.round(((a - b) / Math.abs(b)) * 100) : 0);
  const prod = new Map<string, { cat: string; qty: number; sum: number }>();
  const byCat = new Map<string, number>();
  for (const i of items ?? []) {
    const r = prod.get(i.name) ?? { cat: i.category, qty: 0, sum: 0 }; r.qty += Number(i.qty); r.sum += Number(i.line_total); prod.set(i.name, r);
    byCat.set(i.category, (byCat.get(i.category) ?? 0) + Number(i.line_total));
  }
  const leads = leadsRaw ?? [];
  const funnel = [["Ön kayıt", leads.length], ["Arandı / takipte", leads.filter((l) => l.status !== "new").length], ["Üye oldu", leads.filter((l) => l.status === "converted").length]] as const;
  const srcMax = Math.max(1, ...Object.values(cs.by_source).map((x) => Math.abs(Number(x.sum))));
  const methodTotal = Math.max(1, Object.values(cs.by_method).reduce((a, b) => a + Math.max(0, Number(b)), 0));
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
  const closed = (visits ?? []).filter((v) => v.checked_out_at);
  const avgMin = closed.length ? closed.reduce((a, v) => a + (new Date(v.checked_out_at!).getTime() - new Date(v.checked_in_at).getTime()) / 6e4, 0) / closed.length : 0;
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
    <Card><span className="text-[13.5px] font-medium text-muted">{l}</span><span className="tnum text-[26px] font-semibold tracking-tight">{v}</span>{s && <span className="text-[13px] text-muted">{s}</span>}</Card>
  );

  return (
    <>
      <PageHeader title="Raporlar" sub={`${date(fromDay)} – ${date(today)}`}
        actions={<><Segmented active={String(days)} items={RANGES.map((r) => ({ key: String(r.d), label: r.l, href: `/raporlar?gun=${r.d}` }))} />
          <a href={`/satislar/csv?tur=paket&aralik=${days}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-card hover:bg-soft"><Download size={16} aria-hidden="true" />Satış CSV</a></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="gap-2"><span className="text-[13.5px] font-medium text-muted">Net tahsilat</span><span className="tnum text-[28px] font-semibold tracking-tight">{tl(cs.total)}</span><span className="flex items-center gap-2 text-[13px] text-muted"><Delta value={pctChange(Number(cs.total), Number(ps.total))} suffix="%" /> önceki {days} güne göre</span></Card>
        <Card className="gap-2"><span className="text-[13.5px] font-medium text-muted">Toplam giriş</span><span className="tnum text-[28px] font-semibold tracking-tight">{visits?.length ?? 0}</span><span className="flex items-center gap-2 text-[13px] text-muted"><Delta value={pctChange(visits?.length ?? 0, prevVisits.count ?? 0)} suffix="%" /> önceki döneme göre</span></Card>
        <Card className="gap-2"><span className="text-[13.5px] font-medium text-muted">Ortalama oturum</span><span className="tnum text-[28px] font-semibold tracking-tight">{Math.floor(avgMin / 60)} sa {Math.round(avgMin % 60)} dk</span><span className="text-[13px] text-muted">Çıkış okutulan {closed.length} ziyaret</span></Card>
        <Card className="gap-2"><span className="text-[13.5px] font-medium text-muted">Adisyon cirosu</span><span className="tnum text-[28px] font-semibold tracking-tight">{tl(cs.by_source.adisyon?.sum ?? 0)}</span><span className="text-[13px] text-muted">{cs.by_source.adisyon?.n ?? 0} adisyon · ortalama {tl(cs.by_source.adisyon?.n ? Math.round(Number(cs.by_source.adisyon.sum) / cs.by_source.adisyon.n) : 0)}</span></Card>
      </div>
      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(360px,1fr))]">
        <Card>
          <CardTitle sub="Tahsil edilen tutarlar, iadeler düşülmüş">Gelir kaynakları</CardTitle>
          {Object.entries(SOURCE).map(([k, l]) => { const v = Number(cs.by_source[k]?.sum ?? 0); const pv = Number(ps.by_source[k]?.sum ?? 0); return (
            <div key={k} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[14px]"><span>{l}</span><span className="tnum flex items-center gap-2 font-semibold">{tl(v)} {pv || v ? <Delta value={pctChange(v, pv)} suffix="%" /> : null}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-soft"><div className={`h-full rounded-full ${k === "iade" ? "bg-bad" : "bg-brand"}`} style={{ width: `${(Math.abs(v) / srcMax) * 100}%` }} /></div>
            </div>); })}
        </Card>
        <Card>
          <CardTitle sub="Gün sonu sayımıyla karşılaştırın">Ödeme yöntemleri</CardTitle>
          <div className="flex h-3 overflow-hidden rounded-full bg-soft">{[["cash", "bg-ok"], ["card", "bg-brand"], ["transfer", "bg-violet"]].map(([k, c]) => <div key={k} className={c} style={{ width: `${(Math.max(0, Number(cs.by_method[k] ?? 0)) / methodTotal) * 100}%` }} />)}</div>
          {[["cash", "Nakit", "bg-ok"], ["card", "Kart (POS)", "bg-brand"], ["transfer", "Havale", "bg-violet"]].map(([k, l, c]) => (
            <div key={k} className="flex items-center justify-between text-[14px]"><span className="flex items-center gap-2"><i className={`size-2.5 rounded-sm ${c}`} />{l}</span><span className="tnum font-semibold">{tl(cs.by_method[k] ?? 0)} <span className="font-normal text-muted">· %{Math.round((Math.max(0, Number(cs.by_method[k] ?? 0)) / methodTotal) * 100)}</span></span></div>
          ))}
        </Card>
        <Card>
          <CardTitle sub={`${leads.length} ön kayıt bu dönemde`}>Ön kayıt hunisi</CardTitle>
          {funnel.map(([l, n], i) => (
            <div key={l} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[14px]"><span>{l}</span><span className="tnum font-semibold">{n}{i > 0 && funnel[0][1] ? <span className="font-normal text-muted"> · %{Math.round((n / funnel[0][1]) * 100)}</span> : null}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-violet" style={{ width: `${funnel[0][1] ? (n / funnel[0][1]) * 100 : 0}%` }} /></div>
            </div>
          ))}
          <p className="text-[12.5px] text-subtle">Kaynaklar: {[...new Set(leads.map((l) => l.source))].map((src) => `${src} ${leads.filter((l) => l.source === src).length}`).join(" · ") || "—"}. Durumlar: {LEAD.new}, {LEAD.contacted}, {LEAD.converted}.</p>
        </Card>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <Kpi l="Paket satışları" v={tl(revenue - refunds)} s={refunds ? `İade: ${tl(refunds)}` : `${sales.length} satış`} />
        <Kpi l="Aktif üye" v={String(active.count ?? 0)} s={`Bu dönemde yeni kayıt: ${newMembers.count ?? 0}`} />
        <Kpi l="Günlük tek giriş" v={(singles / days).toFixed(1)} s={`Toplam ${singles} bilet`} />
        <Kpi l="Akşam doluluğu" v={`%${eveningPct}`} s="18.00–22.00 ortalaması · hedef %70" />
        <Kpi l="Yenileme oranı" v={ended.length ? `%${Math.round((renewed.length / ended.length) * 100)}` : "—"} s={`${ended.length} üyelik bitti, ${renewed.length} yenilendi`} />
        <Kpi l="Aylıktan yıllığa" v={String(upgrades)} s="Bu dönemde geçen üye" />
      </div>
      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        <Card>
          <CardTitle sub="Adisyon kalemleri">En çok satan ürünler</CardTitle>
          <table className="w-full text-left text-[14px]"><thead><tr className="text-[12px] text-subtle"><th className="border-b border-line py-2.5">ÜRÜN</th><th className="border-b border-line py-2.5">KATEGORİ</th><th className="border-b border-line py-2.5 text-right">ADET</th><th className="border-b border-line py-2.5 text-right">TUTAR</th></tr></thead>
            <tbody>{[...prod].sort((a, b) => b[1].sum - a[1].sum).slice(0, 10).map(([n, r]) => <tr key={n}><td className="border-b border-soft py-2">{n}</td><td className="border-b border-soft py-2 text-muted">{CATEGORY[r.cat]}</td><td className="tnum border-b border-soft py-2 text-right">{r.qty}</td><td className="tnum border-b border-soft py-2 text-right font-semibold">{tl(r.sum)}</td></tr>)}
              {!prod.size && <tr><td colSpan={4} className="py-4 text-muted">Bu dönemde adisyon yok.</td></tr>}</tbody></table>
          {byCat.size > 0 && <p className="text-[12.5px] text-muted">{[...byCat].map(([c, v]) => `${CATEGORY[c]} ${tl(v)}`).join(" · ")}</p>}
        </Card>
        <Card>
          <CardTitle>Paket bazında satış</CardTitle>
          <table className="w-full text-left text-[14.5px]"><thead><tr className="text-[12px] text-subtle"><th className="border-b border-line py-2.5">PAKET</th><th className="border-b border-line py-2.5 text-right">ADET</th><th className="border-b border-line py-2.5 text-right">TUTAR</th></tr></thead>
            <tbody>{[...byPkg].sort((a, b) => b[1].sum - a[1].sum).map(([n, r]) => <tr key={n}><td className="border-b border-soft py-2">{n}</td><td className="border-b border-soft py-2 text-right">{r.n}</td><td className="border-b border-soft py-2 text-right font-semibold">{tl(r.sum)}</td></tr>)}
              {!byPkg.size && <tr><td colSpan={3} className="py-4 text-muted">Bu dönemde satış yok.</td></tr>}</tbody></table>
          <p className="text-[13px] text-muted">Satış anındaki tutarlar; havaleli taksitler tahsil edildikçe gelir kaynaklarına yansır.</p>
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
            <MemberLink id={m.id} className="font-semibold">{m.full_name}</MemberLink>
            <a className="text-sm font-semibold text-brand" href={`https://wa.me/90${m.phone.slice(-10)}`} target="_blank" rel="noreferrer">WhatsApp</a>
          </div>
        ))}
      </Card>
    </>
  );
}
