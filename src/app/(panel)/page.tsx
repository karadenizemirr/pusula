import { createClient } from "@/lib/supabase/server";
import { getOccupancy, recentVisits } from "@/lib/data";
import { currentStaff } from "@/lib/auth";
import { date, todayISO, addDays } from "@/lib/format";
import { HOURS, hourlyPresence, ist, startOfDayISO } from "@/lib/time";
import { DashboardView, type DashData } from "@/components/dashboard-view";

export const dynamic = "force-dynamic";

const greet = () => { const h = ist(new Date()).hour; return h < 6 ? "İyi geceler" : h < 12 ? "Günaydın" : h < 18 ? "İyi günler" : "İyi akşamlar"; };
const dayOf = (iso: string) => ist(new Date(iso)).day;
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export default async function Bugun() {
  const supabase = await createClient();
  const today = todayISO();
  const now = new Date();
  const from28 = startOfDayISO(addDays(today, -28));
  const from30 = startOfDayISO(addDays(today, -29));
  const monthStart = `${today.slice(0, 8)}01`;
  const memFrom = startOfDayISO(monthStart < addDays(today, -13) ? monthStart : addDays(today, -13));
  const yNow = new Date(now.getTime() - 864e5).toISOString();

  const [me, occ, visits, entries, entriesY, active, ending, freezeReqs, runs, hist, overdue, newLeads, shift, ms30, sales30, members] = await Promise.all([
    currentStaff(), getOccupancy(), recentVisits(8),
    supabase.from("visits").select("id", { count: "exact", head: true }).gte("checked_in_at", startOfDayISO(today)),
    supabase.from("visits").select("id", { count: "exact", head: true }).gte("checked_in_at", startOfDayISO(addDays(today, -1))).lte("checked_in_at", yNow),
    supabase.from("member_overview").select("id", { count: "exact", head: true }).in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]),
    supabase.from("member_overview").select("id, full_name, package_name, ends_on, days_left, phone").eq("display_status", "Bitiyor").lte("ends_on", addDays(today, 3)).order("ends_on"),
    supabase.from("freezes").select("id, starts_on, ends_on, memberships(members!memberships_member_id_fkey(full_name))").eq("status", "requested"),
    supabase.from("checklist_runs").select("kind, items").eq("run_date", today),
    supabase.from("visits").select("checked_in_at, checked_out_at").gte("checked_in_at", from28).limit(20000),
    supabase.from("payment_plans").select("amount").is("paid_at", null).lt("due_on", today),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("cash_shifts").select("id").is("closed_at", null).maybeSingle(),
    supabase.from("memberships").select("total, created_at, packages(kind)").gte("created_at", from30).neq("status", "refunded").limit(10000),
    supabase.from("sales").select("total, created_at").eq("status", "completed").gte("created_at", from30).limit(20000),
    supabase.from("members").select("created_at").gte("created_at", memFrom).limit(5000),
  ]);

  const days14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const all = hist.data ?? [];
  const byDay = new Map<string, typeof all>();
  for (const v of all) { const k = dayOf(v.checked_in_at); byDay.set(k, [...(byDay.get(k) ?? []), v]); }

  // Saatlik doluluk ve en yoğun saat (son 4 haftanın aynı günü)
  const nowP = ist(now);
  const todayHourly = hourlyPresence(byDay.get(today) ?? [], today);
  const same = [7, 14, 21, 28].map((k) => addDays(today, -k));
  const avgHourly = HOURS.map((_, i) => same.reduce((s, dd) => s + hourlyPresence(byDay.get(dd) ?? [], dd)[i], 0) / same.length);
  const peak = Math.max(...avgHourly);
  const peakHour = peak > 0 ? HOURS[avgHourly.indexOf(peak)] : null;

  // Kalış süresi (çıkış yapılmış ziyaretler)
  const stayOf = (dd: string) => { const c = (byDay.get(dd) ?? []).filter((v) => v.checked_out_at); return c.length ? Math.round(sum(c.map((v) => (new Date(v.checked_out_at!).getTime() - new Date(v.checked_in_at).getTime()) / 6e4)) / c.length) : 0; };
  const stay14 = days14.map(stayOf);
  const stayPast = stay14.slice(0, -1).filter(Boolean);
  const stayAvg = stayPast.length ? Math.round(sum(stayPast) / stayPast.length) : 0;

  // Ciro: paket (üyelik, kart, kulüp, dolap) + adisyon
  type M = { total: number | string; created_at: string; packages: { kind: string } | null };
  const ms = (ms30.data ?? []) as unknown as M[];
  const ss = sales30.data ?? [];
  const pkgBy = new Map<string, number>(), adBy = new Map<string, number>();
  ms.forEach((m) => pkgBy.set(dayOf(m.created_at), (pkgBy.get(dayOf(m.created_at)) ?? 0) + Number(m.total)));
  ss.forEach((s) => adBy.set(dayOf(s.created_at), (adBy.get(dayOf(s.created_at)) ?? 0) + Number(s.total)));
  const revDays = days14.map((dd) => ({ day: dd, label: date(dd, { day: "numeric", month: "short" }), paket: pkgBy.get(dd) ?? 0, adisyon: adBy.get(dd) ?? 0 }));
  const rev14 = revDays.map((r) => r.paket + r.adisyon);
  const revenue = rev14[13];
  const past7 = rev14.slice(6, 13);
  const avg7 = sum(past7) / 7;
  const kindSum = (ks: string[]) => sum(ms.filter((m) => ks.includes(m.packages?.kind ?? "")).map((m) => Number(m.total)));
  const mix = [
    { label: "Üyelik", value: kindSum(["membership", "combo"]), color: "#2F5BFF" },
    { label: "Tek giriş ve kart", value: kindSum(["single_entry"]), color: "#FFD23F" },
    { label: "Deneme kulübü", value: kindSum(["club"]), color: "#5B3BB0" },
    { label: "Adisyon", value: sum(ss.map((s) => Number(s.total))), color: "#0E8A5F" },
    { label: "Dolap ve oda", value: kindSum(["locker", "room_hourly"]), color: "#B9BCC8" },
  ].filter((p) => p.value > 0);

  const mem = members.data ?? [];
  const new14 = days14.map((dd) => mem.filter((m) => dayOf(m.created_at) === dd).length);
  const newMonth = mem.filter((m) => dayOf(m.created_at) >= monthStart).length;

  const list = (k: "opening" | "closing") => { const it = (runs.data?.find((r) => r.kind === k)?.items as { done: boolean }[] | undefined) ?? []; return { done: it.filter((i) => i.done).length, total: k === "opening" ? 7 : 6 }; };
  const saleCount = ms.filter((m) => dayOf(m.created_at) === today).length;

  const d: DashData = {
    firstName: me?.full_name.split(" ")[0] ?? "", greeting: greet(),
    dateLabel: date(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    occ: { inside: occ.inside, total: occ.total, pct: occ.pct, odak: occ.odak, meydan: occ.meydan, capOdak: occ.capacity.odak, capMeydan: occ.capacity.meydan },
    kpi: {
      entries: entries.count ?? 0, entriesDelta: (entries.count ?? 0) - (entriesY.count ?? 0), entries14: days14.map((dd) => (byDay.get(dd) ?? []).length),
      revenue, revenueVsAvg: avg7 > 0 ? Math.round(((revenue - avg7) / avg7) * 100) : null, rev14,
      revNote: revenue ? `${saleCount} paket · adisyon ${new Intl.NumberFormat("tr-TR").format(adBy.get(today) ?? 0)} ₺ · 7 gün ortalamasına göre` : "Henüz satış yok · son 14 gün",
      active: active.count ?? 0, newMonth, new14, endingSoon: ending.data?.length ?? 0,
      stay: stay14[13] || 0, stayVsAvg: stay14[13] && stayAvg ? stay14[13] - stayAvg : null, stay14,
    },
    hourly: { hours: HOURS, today: todayHourly, avg: avgHourly, nowHour: nowP.hour, peakHour },
    revDays, rev14Total: sum(rev14), mix, mixTotal: sum(mix.map((p) => p.value)),
    todo: {
      shiftOpen: !!shift.data, overdue: { count: overdue.data?.length ?? 0, sum: sum((overdue.data ?? []).map((x) => Number(x.amount))) },
      leads: newLeads.count ?? 0, open: list("opening"), close: list("closing"),
    },
    ending: ending.data ?? [],
    freezes: (freezeReqs.data ?? []).map((f) => ({ id: f.id, starts_on: f.starts_on, ends_on: f.ends_on, name: (f.memberships as unknown as { members: { full_name: string } } | null)?.members?.full_name ?? "Üye" })),
    visits,
  };
  return <DashboardView d={d} />;
}
