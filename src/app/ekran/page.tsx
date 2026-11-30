import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOccupancy } from "@/lib/data";
import { hm, leaders } from "@/lib/leader";
import { date, time } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pusula · Salon ekranı" };

export default async function Ekran() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [today, week, occ] = await Promise.all([leaders("bugun", 8), leaders("hafta", 8), getOccupancy()]);
  const now = new Date();
  const Col = ({ title, list }: { title: string; list: typeof today }) => (
    <section className="flex flex-col gap-4 rounded-3xl bg-white/[0.05] p-8">
      <h2 className="text-[26px] font-semibold text-accent">{title}</h2>
      <ol className="flex flex-col gap-3">
        {list.map((l, i) => (
          <li key={l.member_id} className="flex items-center gap-5 text-[30px]">
            <span className={`tnum flex size-14 shrink-0 items-center justify-center rounded-2xl text-[24px] font-bold ${i === 0 ? "bg-accent text-night" : "bg-white/10"}`}>{l.rank}</span>
            <span className="flex-1 truncate font-semibold">{l.display_name}</span>
            <span className="tnum font-semibold text-white/80">{hm(l.minutes)}</span>
          </li>
        ))}
        {!list.length && <li className="text-[24px] text-white/50">İlk sıra seni bekliyor.</li>}
      </ol>
    </section>
  );
  return (
    <main className="flex min-h-screen flex-col gap-8 bg-night p-10 text-white">
      <meta httpEquiv="refresh" content="60" />
      <header className="flex items-center justify-between">
        <div className="flex items-end gap-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-beyaz.svg" alt="Pusula" className="h-14 w-auto" />
          <span className="pb-1 text-[30px] font-semibold">Bugün kaç saat?</span>
        </div>
        <div className="text-right"><div className="tnum text-[54px] font-semibold leading-none">{time(now)}</div><div className="text-[20px] text-white/70">{date(now, { weekday: "long", day: "numeric", month: "long" })}</div></div>
      </header>
      <div className="grid flex-1 grid-cols-2 gap-8"><Col title="Bugün" list={today} /><Col title="Bu hafta" list={week} /></div>
      <footer className="flex items-center justify-between text-[22px] text-white/70">
        <span>Odak Salonu {occ.odak}/{occ.capacity.odak} · Meydan {occ.meydan}/{occ.capacity.meydan}</span>
        <span>Girişte ve çıkışta QR okutmayı unutma. Hedefine yol al.</span>
      </footer>
    </main>
  );
}
