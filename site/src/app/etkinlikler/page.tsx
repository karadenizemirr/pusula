import type { Metadata } from "next";
import { CalendarHeart, Clock, MapPin } from "lucide-react";
import { getEvents, getSite } from "@/lib/data";
import { clock, EVENT_KINDS, fmt, waLink } from "@/lib/format";
import { PageHero } from "@/components/page-hero";
import { Capacity, EventCard } from "@/components/event-card";
import { EventRegister } from "@/components/event-register";
import { AddToCalendar, Countdown, ShareBar } from "@/components/engage";
import { PostCard } from "@/components/post-card";
import { Item, Reveal, Stagger } from "@/components/reveal";
import { Btn, SectionHead, Wrap } from "@/components/ui";

export const revalidate = 300;
export const metadata: Metadata = { title: "Etkinlikler ve duyurular", description: "Pusula'da söyleşiler, kitap sohbetleri, atölyeler ve duyurular. Kaydını siteden yap, takvimine ekle.", alternates: { canonical: "/etkinlikler" } };

const month = (iso: string) => fmt(iso, { month: "long", year: "numeric" });

export default async function Etkinlikler() {
  const [d, ev] = await Promise.all([getSite(), getEvents()]);
  const [next, ...rest] = ev.upcoming;
  const groups = rest.reduce<{ m: string; items: typeof rest }[]>((a, e) => { const m = month(e.starts_at); const g = a.find((x) => x.m === m); if (g) g.items.push(e); else a.push({ m, items: [e] }); return a; }, []);
  return (
    <>
      <PageHero eyebrow="Etkinlikler ve duyurular" title={<>Çalışmanın <span className="band">dışında da</span> buradayız.</>} lead="Söyleşiler, kitap sohbetleri, atölyeler ve haftalık meydan okumalar. Kaydını yap, takvimine ekle, arkadaşını da getir." />

      {/* SIRADAKİ ETKİNLİK */}
      <section className="pb-20">
        <Wrap>
          {next ? (
            <Reveal className="grid gap-8 overflow-hidden rounded-[32px] bg-night p-8 text-white sm:p-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
              <div className="flex flex-col gap-4">
                <span className="num text-[12px] uppercase tracking-[.1em] text-accent">Sıradaki · {EVENT_KINDS[next.kind] ?? "Etkinlik"}</span>
                <h2 className="display text-[34px] leading-[1.08] sm:text-[48px]">{next.title}</h2>
                {next.description && <p className="max-w-[560px] text-[17px] leading-relaxed text-white/70">{next.description}</p>}
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-white/75">
                  <span className="flex items-center gap-2"><CalendarHeart size={17} aria-hidden="true" />{fmt(next.starts_at, { weekday: "long", day: "numeric", month: "long" })}</span>
                  <span className="flex items-center gap-2"><Clock size={17} aria-hidden="true" />{clock(next.starts_at)}{next.ends_at ? `–${clock(next.ends_at)}` : ""}</span>
                  <span className="flex items-center gap-2"><MapPin size={17} aria-hidden="true" />{next.location}</span>
                </div>
              </div>
              <div className="flex flex-col gap-6 rounded-[24px] bg-white/[0.06] p-6 sm:p-8">
                <Countdown to={next.starts_at} light />
                <Capacity e={next} light />
                <div className="flex flex-wrap items-start gap-2">
                  {next.registration && <EventRegister id={next.id} full={next.left === 0} />}
                  <AddToCalendar e={next} />
                </div>
                <div><ShareBar title={`Pusula'da: ${next.title}`} path="/etkinlikler" compact /></div>
              </div>
            </Reveal>
          ) : (
            <Reveal className="flex flex-col items-center gap-5 rounded-[32px] bg-paper px-6 py-16 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-white text-brand"><CalendarHeart size={26} aria-hidden="true" /></span>
              <h2 className="display text-[28px]">Takvim hazırlanıyor.</h2>
              <p className="max-w-[460px] text-[16px] text-muted">Açılış haftasıyla birlikte söyleşi, kitap sohbeti ve atölyeler burada yayınlanacak. Haber almak için WhatsApp&apos;tan yaz.</p>
              <Btn href={waLink(d.site.whatsapp, "Merhaba, Pusula etkinliklerinden haberdar olmak istiyorum.")} external>Etkinliklerden haberim olsun</Btn>
            </Reveal>
          )}
        </Wrap>
      </section>

      {/* TAKVİM */}
      {groups.length > 0 && (
        <section className="pb-24">
          <Wrap className="flex flex-col gap-12">
            <Reveal><SectionHead deg={90} eyebrow="Takvim" title="Yaklaşan etkinlikler." /></Reveal>
            {groups.map((g) => (
              <div key={g.m} className="flex flex-col gap-5">
                <h3 className="num text-[14px] uppercase tracking-[.08em] text-subtle">{g.m}</h3>
                <Stagger className="grid gap-5 lg:grid-cols-2">{g.items.map((e) => <Item key={e.id} className="h-full"><EventCard e={e} /></Item>)}</Stagger>
              </div>
            ))}
          </Wrap>
        </section>
      )}

      {/* DUYURULAR */}
      <section id="duyurular" className="scroll-mt-16 border-t border-line py-24 sm:py-28">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead deg={180} eyebrow="Duyurular" title="Pusula'dan haberler." lead="Açılış, çalışma saatleri, kampanyalar ve etkinlik duyuruları." /></Reveal>
          {ev.news.length ? (
            <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{ev.news.map((p) => <Item key={p.slug} className="h-full"><PostCard p={p} /></Item>)}</Stagger>
          ) : <p className="text-[16px] text-muted">Henüz duyuru yok.</p>}
        </Wrap>
      </section>

      {/* ARŞİV */}
      {ev.past.length > 0 && (
        <section className="bg-paper py-24">
          <Wrap className="flex flex-col gap-10">
            <Reveal><SectionHead deg={270} eyebrow="Arşiv" title="Geçmiş etkinlikler." /></Reveal>
            <div className="grid gap-5 lg:grid-cols-2">{ev.past.map((e) => <div key={e.id} className="[&>article]:bg-white"><EventCard e={e} past /></div>)}</div>
          </Wrap>
        </section>
      )}
    </>
  );
}
