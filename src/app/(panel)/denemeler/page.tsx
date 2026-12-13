import { createClient } from "@/lib/supabase/server";
import { PageHeader, Stat } from "@/components/ui";
import { todayISO, addDays } from "@/lib/format";
import { BookOpen, CalendarDays, CalendarRange, Users } from "lucide-react";
import { ExamsBoard, type Exam, type Publisher } from "./board";

export const dynamic = "force-dynamic";

export default async function Denemeler() {
  const supabase = await createClient();
  const today = todayISO();
  const [{ data: ex }, { data: pubs }, { data: regs }, { data: canEdit }] = await Promise.all([
    supabase.from("exams").select("*").gte("exam_date", addDays(today, -120)).order("exam_date").order("start_time"),
    supabase.from("publishers").select("id, name, logo_url, website, active, sort").order("active", { ascending: false }).order("sort").order("name"),
    supabase.from("exam_registrations").select("exam_id"),
    supabase.rpc("can_web"),
  ]);
  const count = new Map<string, number>();
  regs?.forEach((r) => count.set(r.exam_id, (count.get(r.exam_id) ?? 0) + 1));
  const exams: Exam[] = (ex ?? []).map((e) => ({ ...e, fee: e.fee == null ? null : Number(e.fee), registered: count.get(e.id) ?? 0 }));
  const perPub = new Map<string, number>();
  exams.forEach((e) => e.publisher_id && perPub.set(e.publisher_id, (perPub.get(e.publisher_id) ?? 0) + 1));
  const publishers: Publisher[] = (pubs ?? []).map((p) => ({ ...p, exams: perPub.get(p.id) ?? 0 }));
  const upcoming = exams.filter((e) => e.exam_date >= today && e.status !== "cancelled");
  const monthEnd = addDays(`${today.slice(0, 8)}01`, 40).slice(0, 8) + "01";
  const thisMonth = upcoming.filter((e) => e.exam_date < monthEnd).length;
  const next = upcoming[0];
  return (
    <>
      <PageHeader title="Deneme takvimi" sub="TYT, AYT, LGS, KPSS ve ara sınıf denemeleri; sitede /deneme-takvimi sayfasında yayınlanır" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Yaklaşan deneme" value={upcoming.length} icon={CalendarRange} sub={next ? `Sıradaki: ${new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" }).format(new Date(next.exam_date + "T12:00:00"))}` : "Takvim boş"} />
        <Stat label="Bu ay" value={thisMonth} icon={CalendarDays} tone="violet" sub="Ay sonuna kadar" />
        <Stat label="Yaklaşanlara kayıt" value={upcoming.reduce((a, e) => a + e.registered, 0)} icon={Users} tone="ok" sub="Site ve panelden" />
        <Stat label="Yayın" value={publishers.filter((p) => p.active).length} icon={BookOpen} tone="accent" sub="Logolu yayınevi" />
      </div>
      <ExamsBoard exams={exams} publishers={publishers} today={today} canEdit={!!canEdit} />
    </>
  );
}
