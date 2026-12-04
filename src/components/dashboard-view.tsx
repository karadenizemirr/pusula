import Link from "next/link";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, CalendarCheck2, CalendarClock, CircleCheck, Clock, DoorOpen, Inbox, ListChecks, MessageCircle, QrCode, Snowflake, Ticket, TrendingUp, Users, Vault, Wallet, type LucideIcon } from "lucide-react";
import { MemberLink, QuickTrigger } from "./quick";
import { AreaSpark, CountUp, Donut, HourlyArea, LiveClock, LiveRefresh, OccRing, RevenueBars, type DayRev, type Part } from "./dash";
import type { Visit } from "@/lib/data";
import { date, time, tl } from "@/lib/format";
import { decideFreeze } from "@/app/(panel)/uyeler/actions";

export type DashData = {
  firstName: string; greeting: string; dateLabel: string;
  occ: { inside: number; total: number; pct: number; odak: number; meydan: number; capOdak: number; capMeydan: number };
  kpi: {
    entries: number; entriesDelta: number; entries14: number[];
    revenue: number; revenueVsAvg: number | null; rev14: number[]; revNote: string;
    active: number; newMonth: number; new14: number[]; endingSoon: number;
    stay: number; stayVsAvg: number | null; stay14: number[];
  };
  hourly: { hours: number[]; today: number[]; avg: number[]; nowHour: number; peakHour: number | null };
  revDays: DayRev[]; rev14Total: number; mix: Part[]; mixTotal: number;
  todo: { shiftOpen: boolean; overdue: { count: number; sum: number }; leads: number; open: { done: number; total: number }; close: { done: number; total: number } };
  ending: { id: string; full_name: string; package_name: string | null; days_left: number | null; ends_on: string | null; phone: string }[];
  freezes: { id: string; name: string; starts_on: string; ends_on: string }[];
  visits: Visit[];
};

function Chip({ v, suffix = "", invert }: { v: number | null; suffix?: string; invert?: boolean }) {
  if (v == null || !isFinite(v) || v === 0) return <span className="rounded-md bg-soft px-1.5 py-0.5 text-[11.5px] font-semibold text-subtle">değişim yok</span>;
  const good = invert ? v < 0 : v > 0;
  return <span className={`tnum inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold ${good ? "bg-ok-tint text-ok" : "bg-bad-tint text-bad"}`}>{v > 0 ? <ArrowUpRight size={12} /> : <ArrowDownLeft size={12} />}{Math.abs(v)}{suffix}</span>;
}

function Kpi({ label, icon: Icon, tone, value, kind, chip, note, spark, sparkLabel, delay }: {
  label: string; icon: LucideIcon; tone: "brand" | "ok" | "violet" | "accent"; value: number; kind?: "num" | "tl" | "dur"; chip: React.ReactNode; note: string; spark: number[]; sparkLabel: string; delay: number;
}) {
  const t = { brand: "bg-brand-tint text-brand", ok: "bg-ok-tint text-ok", violet: "bg-violet-tint text-violet", accent: "bg-[#FFF6CC] text-[#7A5D00]" }[tone];
  return (
    <section className="rise lift flex flex-col gap-3 overflow-hidden rounded-2xl border border-line bg-white p-5 pb-3 shadow-card" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between"><span className="text-[13px] font-medium text-muted">{label}</span><span className={`flex size-8 items-center justify-center rounded-lg ${t}`}><Icon size={16} aria-hidden="true" /></span></div>
      <div className="flex items-end gap-2"><CountUp value={value} kind={kind} className="text-[30px] font-semibold leading-none tracking-tight" />{chip}</div>
      <span className="text-[12.5px] text-subtle">{note}</span>
      <div className="-mx-5 -mb-3"><AreaSpark values={spark} tone={tone} label={sparkLabel} /></div>
    </section>
  );
}

function Panel({ title, sub, icon: Icon, right, children, className = "", delay = 0 }: { title: string; sub?: React.ReactNode; icon?: LucideIcon; right?: React.ReactNode; children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <section className={`rise flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-card ${className}`} style={{ animationDelay: `${delay}ms` }}>
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {Icon && <span className="flex size-8 items-center justify-center rounded-lg bg-soft text-muted"><Icon size={16} aria-hidden="true" /></span>}
          <div className="flex flex-col"><h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>{sub && <p className="text-[12.5px] text-subtle">{sub}</p>}</div>
        </div>
        {right}
      </header>
      {children}
    </section>
  );
}

const heroBtn = "inline-flex min-h-10 items-center gap-2 rounded-xl px-3.5 text-[14px] font-semibold transition";

export function DashboardView({ d }: { d: DashData }) {
  const { occ, kpi, todo } = d;
  const todos: { href: string; icon: LucideIcon; tone: string; t: string; s: string }[] = [
    ...(!todo.shiftOpen ? [{ href: "/gun-sonu", icon: Vault, tone: "bg-bad-tint text-bad", t: "Kasa açılmadı", s: "Gün başı nakdiyle kasayı açın" }] : []),
    ...(todo.overdue.count ? [{ href: "/tahsilatlar?g=gecikmis", icon: CalendarCheck2, tone: "bg-warn-tint text-warn", t: `${todo.overdue.count} gecikmiş taksit`, s: `Toplam ${tl(todo.overdue.sum)}` }] : []),
    ...(todo.leads ? [{ href: "/on-kayitlar", icon: Inbox, tone: "bg-violet-tint text-violet", t: `${todo.leads} yeni ön kayıt`, s: "Aranmayı bekliyor" }] : []),
  ];
  const todoCount = todos.length + d.freezes.length + (todo.open.done < todo.open.total ? 1 : 0);

  return (
    <>
      {/* Canlı bant */}
      <section className="rise relative overflow-hidden rounded-3xl bg-night p-6 text-white shadow-pop sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-32 size-[420px] rounded-full bg-brand/40 blur-[110px]" />
          <div className="absolute -bottom-40 left-1/4 size-[360px] rounded-full bg-accent/15 blur-[110px]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_top_right,#000_20%,transparent_70%)]" />
        </div>
        <div className="relative grid grid-cols-[minmax(0,1fr)] gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-3"><LiveRefresh /><span className="text-[13px] text-white/55">{d.dateLabel}</span></div>
            <div className="flex flex-col gap-1">
              <h1 className="text-[26px] font-semibold tracking-tight sm:text-[38px]">{d.greeting}, {d.firstName}</h1>
              <p className="text-[15px] text-white/65">Saat <b className="text-white"><LiveClock /></b> · içeride <b className="text-white">{occ.inside} kişi</b>{d.hourly.peakHour != null ? <> · bugün en yoğun saat genelde <b className="text-white">{d.hourly.peakHour}.00</b></> : null}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <QuickTrigger kind="new" icon="user" className="!border-0 !bg-accent !text-night !shadow-none hover:!brightness-95">Yeni üye</QuickTrigger>
              <QuickTrigger kind="sell" icon="wallet" className="!border-white/10 !bg-white/10 !text-white !shadow-none hover:!bg-white/15">Paket sat</QuickTrigger>
              <Link href="/kasa#tek-giris" className={`${heroBtn} bg-white/10 text-white ring-1 ring-white/10 hover:bg-white/15`}><Ticket size={16} aria-hidden="true" />Tek giriş</Link>
              <Link href="/kasa" className={`${heroBtn} bg-white/10 text-white ring-1 ring-white/10 hover:bg-white/15`}><QrCode size={16} aria-hidden="true" />QR okut</Link>
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 backdrop-blur sm:gap-6 sm:p-5">
            <OccRing pct={occ.pct} inside={occ.inside} total={occ.total} />
            <div className="flex min-w-0 flex-1 flex-col gap-3 sm:min-w-[170px]">
              <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-white/55">Doluluk %{occ.pct}</span>
              {[["Odak Salonu", occ.odak, occ.capOdak, "bg-[#7C9BFF]"], ["Meydan", occ.meydan, occ.capMeydan, "bg-accent"]].map(([n, v, c, col]) => (
                <div key={n as string} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[13px]"><span className="text-white/75">{n}</span><b className="tnum">{v as number}/{c as number}</b></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className={`dash-grow h-full rounded-full ${col}`} style={{ width: `${Math.min(100, ((v as number) / Math.max(1, c as number)) * 100)}%`, transformOrigin: "left" }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Göstergeler */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi delay={60} label="Bugünkü giriş" icon={DoorOpen} tone="brand" value={kpi.entries} chip={<Chip v={kpi.entriesDelta} />} note="Dün bu saate göre · son 14 gün" spark={kpi.entries14} sparkLabel="Son 14 günün giriş sayıları" />
        <Kpi delay={120} label="Bugünkü ciro" icon={Wallet} tone="ok" kind="tl" value={kpi.revenue} chip={<Chip v={kpi.revenueVsAvg} suffix="%" />} note={kpi.revNote} spark={kpi.rev14} sparkLabel="Son 14 günün cirosu" />
        <Kpi delay={180} label="Aktif üye" icon={Users} tone="violet" value={kpi.active} chip={<span className="tnum rounded-md bg-violet-tint px-1.5 py-0.5 text-[11.5px] font-semibold text-violet">+{kpi.newMonth} bu ay</span>} note={kpi.endingSoon ? `${kpi.endingSoon} üyelik 3 gün içinde bitiyor` : "Yakında biten üyelik yok"} spark={kpi.new14} sparkLabel="Son 14 günün yeni üyeleri" />
        <Kpi delay={240} label="Ortalama kalış" icon={Clock} tone="accent" kind="dur" value={kpi.stay} chip={<Chip v={kpi.stayVsAvg} suffix=" dk" />} note={kpi.stay ? "Bugün çıkış yapanlar · 14 gün ortalamasına göre" : "Bugün henüz çıkış yok · son 14 gün"} spark={kpi.stay14} sparkLabel="Son 14 günün ortalama kalış süresi" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel delay={300} className="xl:col-span-2" title="Saatlik doluluk" icon={TrendingUp} sub="Bugün ve son 4 haftanın aynı günü · üzerine gelin"
          right={<span className="hidden items-center gap-3 text-[12px] text-muted sm:flex"><span className="flex items-center gap-1.5"><i className="h-[3px] w-3.5 rounded bg-brand" />Bugün</span><span className="flex items-center gap-1.5"><i className="h-0 w-3.5 border-t-2 border-dashed border-night/40" />Ortalama</span></span>}>
          <HourlyArea hours={d.hourly.hours} today={d.hourly.today} avg={d.hourly.avg} capacity={occ.total} nowHour={d.hourly.nowHour} />
        </Panel>

        <Panel delay={360} title="Yapılacaklar" icon={ListChecks} right={todoCount ? <span className="tnum rounded-full bg-warn-tint px-2.5 py-0.5 text-[12px] font-semibold text-warn">{todoCount}</span> : <span className="rounded-full bg-ok-tint px-2.5 py-0.5 text-[12px] font-semibold text-ok">Tamam</span>}>
          <div className="-mx-1 flex flex-col">
            {todos.map((t) => (
              <Link key={t.href} href={t.href} className="group flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-[#FAFAF8]">
                <span className={`flex size-9 items-center justify-center rounded-xl ${t.tone}`}><t.icon size={17} aria-hidden="true" /></span>
                <span className="flex flex-1 flex-col"><span className="text-[14px] font-semibold">{t.t}</span><span className="text-[12.5px] text-subtle">{t.s}</span></span>
                <ArrowRight size={15} className="text-subtle transition group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden="true" />
              </Link>
            ))}
            {([["Açılış listesi", todo.open], ["Kapanış listesi", todo.close]] as const).map(([label, st]) => (
              <Link key={label} href="/kontrol" className="flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-[#FAFAF8]">
                <span className={`flex size-9 items-center justify-center rounded-xl ${st.done === st.total ? "bg-ok-tint text-ok" : "bg-soft text-muted"}`}><CircleCheck size={17} aria-hidden="true" /></span>
                <span className="flex flex-1 flex-col gap-1.5"><span className="text-[14px] font-semibold">{label}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-soft"><span className={`block h-full rounded-full ${st.done === st.total ? "bg-ok" : "bg-brand"}`} style={{ width: `${(st.done / st.total) * 100}%` }} /></span></span>
                <span className="tnum text-[13px] font-semibold text-muted">{st.done}/{st.total}</span>
              </Link>
            ))}
            {d.freezes.map((f) => (
              <div key={f.id} className="flex items-center gap-3 rounded-xl px-1 py-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-brand-tint text-brand"><Snowflake size={17} aria-hidden="true" /></span>
                <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{f.name}</span><span className="text-[12.5px] text-subtle">Dondurma · {date(f.starts_on, { day: "numeric", month: "short" })}–{date(f.ends_on, { day: "numeric", month: "short" })}</span></span>
                {(["reject", "approve"] as const).map((x) => (
                  <form key={x} action={decideFreeze}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="decision" value={x} />
                    <button className={`min-h-9 rounded-lg px-2.5 text-[12.5px] font-semibold ${x === "approve" ? "bg-brand text-white" : "border border-line"}`}>{x === "approve" ? "Onayla" : "Reddet"}</button></form>
                ))}
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel delay={420} className="xl:col-span-2" title="Son 14 gün ciro" icon={Wallet}
          sub={<span className="flex items-center gap-3"><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-brand" />Paket</span><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-[#C9D4FF]" />Adisyon</span><span>· bugün sarı</span></span>}
          right={<div className="flex flex-col items-end"><CountUp value={d.rev14Total} kind="tl" className="text-[20px] font-semibold tracking-tight" /><span className="text-[12px] text-subtle">14 gün toplam</span></div>}>
          <RevenueBars days={d.revDays} />
        </Panel>
        <Panel delay={480} title="Gelir dağılımı" icon={TrendingUp} sub="Son 30 gün">
          <Donut parts={d.mix} center={tl(d.mixTotal)} />
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel delay={540} className="xl:col-span-2" title="Canlı akış" icon={DoorOpen} sub="Son giriş ve çıkışlar" right={<Link href="/kasa" className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:underline">Kasaya git<ArrowRight size={14} aria-hidden="true" /></Link>}>
          {d.visits.length === 0 ? <p className="py-8 text-center text-[14px] text-subtle">Henüz hareket yok. İlk girişler geldikçe burası canlanır.</p> : (
            <ol className="relative flex flex-col">
              <span className="absolute bottom-3 left-[17px] top-3 w-px bg-line" aria-hidden="true" />
              {d.visits.map((v) => {
                const out = !!v.checked_out_at;
                return (
                  <li key={v.id} className="relative flex items-center gap-3 py-2">
                    <span className={`relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${out ? "bg-soft text-subtle" : "bg-brand text-white"}`} aria-hidden="true">{out ? <ArrowUpRight size={15} /> : <ArrowDownLeft size={15} />}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[14px] font-semibold">{v.members?.full_name ?? "Tek giriş bileti"}</span>
                      <span className="truncate text-[12.5px] text-subtle">{out ? "Çıkış" : "Giriş"} · {v.memberships?.packages?.name ?? "—"} · {v.hall === "odak" ? "Odak" : "Meydan"}</span>
                    </span>
                    <span className="tnum rounded-lg bg-soft px-2 py-1 text-[12.5px] font-semibold text-muted">{time(out ? v.checked_out_at : v.checked_in_at)}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>
        <Panel delay={600} title="Biten üyelikler" icon={CalendarClock} sub="3 gün içinde">
          {d.ending.length === 0 ? <p className="py-8 text-center text-[14px] text-subtle">Yakında biten üyelik yok.</p> : (
            <ul className="-mx-1 flex flex-col">
              {d.ending.map((m) => (
                <li key={m.id} className="flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-[#FAFAF8]">
                  <span className={`tnum flex size-9 shrink-0 flex-col items-center justify-center rounded-xl text-[13px] font-bold leading-none ${m.days_left === 0 ? "bg-bad-tint text-bad" : "bg-warn-tint text-warn"}`}>{m.days_left ?? 0}<span className="text-[9px] font-semibold">gün</span></span>
                  <span className="flex min-w-0 flex-1 flex-col"><MemberLink id={m.id} className="truncate text-[14px] font-semibold hover:text-brand">{m.full_name}</MemberLink><span className="text-[12.5px] text-subtle">{m.package_name} · {m.days_left === 0 ? "bugün bitiyor" : `bitiş ${date(m.ends_on, { day: "numeric", month: "short" })}`}</span></span>
                  <a className="flex size-9 items-center justify-center rounded-xl border border-line text-ok hover:bg-ok-tint" target="_blank" rel="noreferrer" aria-label={`${m.full_name} için WhatsApp hatırlatması`}
                    href={`https://wa.me/90${m.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(`Merhaba ${m.full_name.split(" ")[0]}, Pusula üyeliğin ${date(m.ends_on, { day: "numeric", month: "long" })} tarihinde bitiyor. Yenilemek için kasaya uğrayabilirsin.`)}`}><MessageCircle size={16} /></a>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
