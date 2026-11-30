import Link from "next/link";
import { CalendarHeart, Plus, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, Empty, PageHeader } from "@/components/ui";
import { date, time, todayISO } from "@/lib/format";
import { EventForm, KINDS } from "./form";

export const dynamic = "force-dynamic";

export default async function Etkinlikler() {
  const supabase = await createClient();
  const { data } = await supabase.from("events").select("id, title, kind, starts_at, ends_at, location, capacity, cancelled, event_registrations(attended)").order("starts_at", { ascending: false }).limit(100);
  const now = new Date().toISOString();
  const up = (data ?? []).filter((e) => e.starts_at >= now).reverse(), past = (data ?? []).filter((e) => e.starts_at < now);
  const Row = ({ e }: { e: NonNullable<typeof data>[number] }) => {
    const regs = (e.event_registrations as { attended: boolean }[]) ?? [];
    return (
      <Link href={`/etkinlikler/${e.id}`} className={`flex flex-wrap items-center gap-4 border-b border-soft px-5 py-3.5 last:border-0 hover:bg-[#FAFAF8] ${e.cancelled ? "opacity-50" : ""}`}>
        <div className="flex w-14 flex-col items-center rounded-xl bg-brand-tint py-1.5 text-brand-dark"><span className="text-[11px] font-semibold uppercase">{date(e.starts_at, { month: "short" })}</span><span className="tnum text-[20px] font-semibold leading-none">{date(e.starts_at, { day: "numeric" })}</span></div>
        <div className="flex min-w-0 flex-1 flex-col"><span className="text-[15px] font-semibold">{e.title}{e.cancelled && " · iptal"}</span><span className="text-[13px] text-muted">{KINDS[e.kind] ?? e.kind} · {time(e.starts_at)}{e.ends_at ? `–${time(e.ends_at)}` : ""} · {e.location}</span></div>
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-muted"><Users size={15} aria-hidden="true" />{regs.length}{e.capacity ? ` / ${e.capacity}` : ""}{past.includes(e) ? ` · ${regs.filter((r) => r.attended).length} katıldı` : ""}</span>
      </Link>
    );
  };
  return (
    <>
      <PageHeader title="Etkinlikler" sub="Söyleşi, kitap sohbeti ve meydan okumalar; kayıt ve yoklama" />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card pad={false}><div className="p-5 pb-2"><CardTitle icon={CalendarHeart}>Yaklaşan</CardTitle></div>{up.length ? up.map((e) => <Row key={e.id} e={e} />) : <Empty icon={CalendarHeart} title="Planlanmış etkinlik yok" />}</Card>
          {past.length > 0 && <Card pad={false}><div className="p-5 pb-2"><CardTitle>Geçmiş</CardTitle></div>{past.slice(0, 20).map((e) => <Row key={e.id} e={e} />)}</Card>}
        </div>
        <Card><CardTitle icon={Plus}>Yeni etkinlik</CardTitle><EventForm today={todayISO()} /></Card>
      </div>
    </>
  );
}
