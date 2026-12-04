import Link from "next/link";
import { Activity, CalendarCheck2, CalendarClock, CircleCheck, Coffee, DoorOpen, Inbox, ListChecks, MessageCircle, ShoppingBasket, Snowflake, Ticket, UserPlus, Users, Vault, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getOccupancy, recentVisits } from "@/lib/data";
import { currentStaff } from "@/lib/auth";
import { Bar, Card, CardTitle, Delta, Empty, LinkButton, PageHeader, Stat } from "@/components/ui";
import { Gauge, HourlyChart, Sparkbars } from "@/components/charts";
import { VisitList } from "@/components/visit-list";
import { date, tl, todayISO, addDays } from "@/lib/format";
import { HOURS, hourlyPresence, ist, startOfDayISO } from "@/lib/time";
import { decideFreeze } from "./uyeler/actions";
import { MemberLink, QuickTrigger } from "@/components/quick";

export const dynamic = "force-dynamic";

function greet() { const h = ist(new Date()).hour; return h < 12 ? "Günaydın" : h < 18 ? "İyi günler" : "İyi akşamlar"; }

export default async function Bugun() {
  const supabase = await createClient();
  const today = todayISO();
  const from28 = startOfDayISO(addDays(today, -28));
  const now = new Date();
  const yNow = new Date(now.getTime() - 864e5).toISOString();
  const [me, occ, visits, entries, entriesY, sales, active, ending, freezeReqs, runs, hist, ads, overdue, newLeads, shift] = await Promise.all([
    currentStaff(), getOccupancy(), recentVisits(7),
    supabase.from("visits").select("id", { count: "exact", head: true }).gte("checked_in_at", startOfDayISO(today)),
    supabase.from("visits").select("id", { count: "exact", head: true }).gte("checked_in_at", startOfDayISO(addDays(today, -1))).lte("checked_in_at", yNow),
    supabase.from("memberships").select("id, total, packages(name)").gte("created_at", startOfDayISO(today)).neq("status", "refunded"),
    supabase.from("member_overview").select("id", { count: "exact", head: true }).in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]),
    supabase.from("member_overview").select("id, full_name, package_name, ends_on, days_left, phone").eq("display_status", "Bitiyor").lte("ends_on", addDays(today, 3)).order("ends_on"),
    supabase.from("freezes").select("id, starts_on, ends_on, memberships(members!memberships_member_id_fkey(full_name))").eq("status", "requested"),
    supabase.from("checklist_runs").select("kind, items").eq("run_date", today),
    supabase.from("visits").select("checked_in_at, checked_out_at").gte("checked_in_at", from28).limit(20000),
    supabase.from("sales").select("total").eq("status", "completed").gte("created_at", startOfDayISO(today)),
    supabase.from("payment_plans").select("amount").is("paid_at", null).lt("due_on", today),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("cash_shifts").select("id, opened_at").is("closed_at", null).maybeSingle(),
  ]);
  const adTotal = (ads.data ?? []).reduce((a, x) => a + Number(x.total), 0);
  const overdueSum = (overdue.data ?? []).reduce((a, x) => a + Number(x.amount), 0);

  const nowP = ist(now);
  const all = hist.data ?? [];
  const todayHourly = hourlyPresence(all, today);
  const sameDays = [7, 14, 21, 28].map((d) => addDays(today, -d));
  const avgHourly = HOURS.map((_, i) => sameDays.reduce((s, d) => s + hourlyPresence(all.filter((v) => ist(new Date(v.checked_in_at)).day === d), d)[i], 0) / sameDays.length);
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => all.filter((v) => ist(new Date(v.checked_in_at)).day === d).length);
  const saleTotal = (sales.data ?? []).reduce((s, x) => s + Number(x.total), 0) + adTotal;
  const saleNames = (sales.data ?? []).map((s) => (s.packages as unknown as { name: string } | null)?.name).filter(Boolean) as string[];
  const list = (k: "opening" | "closing") => { const it = (runs.data?.find((r) => r.kind === k)?.items as { done: boolean }[] | undefined) ?? []; return { done: it.filter((i) => i.done).length, total: k === "opening" ? 7 : 6 }; };
  const open = list("opening"), close = list("closing");
  const todoCount = (ending.data?.length ?? 0) + (freezeReqs.data?.length ?? 0) + (open.done < open.total ? 1 : 0) + (overdue.data?.length ? 1 : 0) + (newLeads.count ? 1 : 0) + (shift.data ? 0 : 1);

  return (
    <>
      <PageHeader title={`${greet()}, ${me?.full_name.split(" ")[0] ?? ""}`} sub={date(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        actions={<><QuickTrigger kind="new" icon="user">Yeni üye</QuickTrigger><QuickTrigger kind="sell" icon="wallet">Paket sat</QuickTrigger><LinkButton href="/kasa" variant="primary" icon={Ticket}>Tek giriş</LinkButton></>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex-row items-center gap-5">
          <Gauge pct={occ.pct} label={`Doluluk yüzde ${occ.pct}`} />
          <div className="flex flex-1 flex-col gap-2">
            <span className="text-[13px] font-medium text-muted">Şu an içeride</span>
            <span className="tnum text-[28px] font-semibold leading-none">{occ.inside}<span className="text-[15px] font-medium text-subtle"> / {occ.total}</span></span>
            <div className="flex flex-col gap-1.5 text-[12px] text-muted">
              <div className="flex justify-between"><span>Odak</span><span className="tnum font-semibold text-ink">{occ.odak}/{occ.capacity.odak}</span></div>
              <Bar pct={(occ.odak / occ.capacity.odak) * 100} />
              <div className="flex justify-between"><span>Meydan</span><span className="tnum font-semibold text-ink">{occ.meydan}/{occ.capacity.meydan}</span></div>
              <Bar pct={(occ.meydan / Math.max(1, occ.capacity.meydan)) * 100} light />
            </div>
          </div>
        </Card>
        <Stat label="Bugünkü giriş" value={entries.count ?? 0} icon={DoorOpen} sub={<span className="flex items-center gap-2"><Delta value={(entries.count ?? 0) - (entriesY.count ?? 0)} /> dün bu saate göre</span>}>
          <Sparkbars values={last7} label="Son 7 günün giriş sayıları" />
        </Stat>
        <Stat label="Bugünkü satış" value={tl(saleTotal)} icon={Wallet} tone="ok" sub={saleNames.length || adTotal ? `${saleNames.length} paket · adisyon ${tl(adTotal)}` : "Henüz satış yok"} />
        <Stat label="Aktif üye" value={active.count ?? 0} icon={Users} tone="violet" sub={`3 gün içinde bitecek: ${ending.data?.length ?? 0}`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardTitle icon={Activity} sub="Çubuk: bugün içeridekiler · çizgi: son 4 haftanın aynı günü"
            right={<span className="flex items-center gap-3 text-[12px] text-muted"><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-brand" />Bugün</span><span className="flex items-center gap-1.5"><i className="h-0.5 w-3 bg-night/60" />Ortalama</span></span>}>
            Saatlik doluluk
          </CardTitle>
          <HourlyChart hours={HOURS} today={todayHourly} avg={avgHourly} capacity={occ.total} nowHour={nowP.hour} />
        </Card>
        <Card>
          <CardTitle icon={ListChecks} right={todoCount ? <span className="tnum rounded-full bg-warn-tint px-2 py-0.5 text-[12px] font-semibold text-warn">{todoCount}</span> : null}>Yapılacaklar</CardTitle>
          <div className="flex flex-col">
            {[
              !shift.data && { href: "/gun-sonu", icon: Vault, tone: "bg-bad-tint text-bad", t: "Kasa açılmadı", s: "Gün başı nakdiyle kasayı açın" },
              overdue.data?.length && { href: "/tahsilatlar?g=gecikmis", icon: CalendarCheck2, tone: "bg-warn-tint text-warn", t: `${overdue.data.length} gecikmiş taksit`, s: `Toplam ${tl(overdueSum)}` },
              newLeads.count && { href: "/on-kayitlar", icon: Inbox, tone: "bg-violet-tint text-violet", t: `${newLeads.count} yeni ön kayıt`, s: "Aranmayı bekliyor" },
            ].filter(Boolean).map((x) => { const t = x as { href: string; icon: typeof Vault; tone: string; t: string; s: string }; return (
              <Link key={t.href} href={t.href} className="flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-[#FAFAF8]">
                <span className={`flex size-8 items-center justify-center rounded-lg ${t.tone}`}><t.icon size={16} aria-hidden="true" /></span>
                <div className="flex flex-1 flex-col"><span className="text-[14px] font-semibold">{t.t}</span><span className="text-[12.5px] text-subtle">{t.s}</span></div>
              </Link>); })}
            {[["opening", "Açılış listesi", open], ["closing", "Kapanış listesi", close]].map(([k, label, s]) => {
              const st = s as { done: number; total: number };
              return (
                <Link key={k as string} href="/kontrol" className="flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-[#FAFAF8]">
                  <span className={`flex size-8 items-center justify-center rounded-lg ${st.done === st.total ? "bg-ok-tint text-ok" : "bg-soft text-muted"}`}><CircleCheck size={16} aria-hidden="true" /></span>
                  <div className="flex flex-1 flex-col gap-1"><span className="text-[14px] font-semibold">{label as string}</span><Bar pct={(st.done / st.total) * 100} /></div>
                  <span className="tnum text-[13px] font-medium text-muted">{st.done}/{st.total}</span>
                </Link>
              );
            })}
            {ending.data?.map((m) => (
              <div key={m.id} className="flex items-center gap-3 rounded-xl px-1 py-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-warn-tint text-warn"><CalendarClock size={16} aria-hidden="true" /></span>
                <div className="flex min-w-0 flex-1 flex-col"><MemberLink id={m.id} className="truncate text-[14px] font-semibold hover:text-brand">{m.full_name}</MemberLink>
                  <span className="text-[12.5px] text-subtle">{m.package_name} · {m.days_left === 0 ? "bugün bitiyor" : `${m.days_left} gün kaldı`}</span></div>
                <a className="flex size-8 items-center justify-center rounded-lg border border-line text-ok hover:bg-ok-tint" target="_blank" rel="noreferrer" aria-label={`${m.full_name} için WhatsApp hatırlatması`}
                  href={`https://wa.me/90${m.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`Merhaba ${m.full_name.split(" ")[0]}, Pusula üyeliğin ${date(m.ends_on, { day: "numeric", month: "long" })} tarihinde bitiyor. Yenilemek için kasaya uğrayabilirsin.`)}`}><MessageCircle size={16} /></a>
              </div>
            ))}
            {freezeReqs.data?.map((f) => (
              <div key={f.id} className="flex items-center gap-3 rounded-xl px-1 py-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-brand-tint text-brand"><Snowflake size={16} aria-hidden="true" /></span>
                <div className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{(f.memberships as unknown as { members: { full_name: string } })?.members?.full_name}</span>
                  <span className="text-[12.5px] text-subtle">Dondurma · {date(f.starts_on, { day: "numeric", month: "short" })}–{date(f.ends_on, { day: "numeric", month: "short" })}</span></div>
                {(["reject", "approve"] as const).map((d) => (
                  <form key={d} action={decideFreeze}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="decision" value={d} />
                    <button className={`rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold ${d === "approve" ? "bg-brand text-white" : "border border-line"}`}>{d === "approve" ? "Onayla" : "Reddet"}</button></form>
                ))}
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardTitle icon={DoorOpen} right={<Link href="/kasa" className="text-[13px] font-semibold text-brand hover:underline">Kasaya git →</Link>}>Son hareketler</CardTitle>
          <VisitList visits={visits} />
        </Card>
        <Card>
          <CardTitle icon={Coffee}>Hızlı işlemler</CardTitle>
          <div className="grid grid-cols-2 gap-2.5">
            {[["/kasa", "QR okut", Ticket], ["/adisyon", "Adisyon", ShoppingBasket], ["/uyeler/yeni", "Yeni üye", UserPlus], ["/paket-sat", "Paket sat", Wallet]].map(([href, label, Icon]) => {
              const I = Icon as typeof Ticket;
              return <Link key={href as string} href={href as string} className="flex flex-col gap-3 rounded-xl border border-line p-3.5 transition hover:border-brand/40 hover:bg-brand-tint/40"><I size={18} className="text-brand" aria-hidden="true" /><span className="text-[13.5px] font-semibold">{label as string}</span></Link>;
            })}
          </div>
          {!visits.length && <Empty icon={Coffee} title="Sakin bir gün">İlk girişler geldikçe bu sayfa canlanır.</Empty>}
        </Card>
      </div>
    </>
  );
}
