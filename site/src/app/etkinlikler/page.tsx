import type { Metadata } from "next";
import { CalendarHeart } from "lucide-react";
import { getSite } from "@/lib/data";
import { waLink } from "@/lib/format";
import { PageHero } from "@/components/page-hero";
import { EventCard } from "@/components/event-card";
import { Item, Stagger } from "@/components/reveal";
import { Btn, Wrap } from "@/components/ui";

export const revalidate = 300;
export const metadata: Metadata = { title: "Etkinlikler", description: "Pusula'da söyleşiler, kitap sohbetleri, atölyeler ve meydan okumalar. Kaydını siteden yap.", alternates: { canonical: "/etkinlikler" } };

export default async function Etkinlikler() {
  const d = await getSite();
  return (
    <>
      <PageHero eyebrow="ETKİNLİKLER" title={<>Çalışmanın <span className="band">dışında da</span> buradayız.</>} lead="Söyleşiler, kitap sohbetleri, atölyeler ve haftalık meydan okumalar. Kontenjan sınırlı; kaydını aşağıdan yap, seni hatırlatma mesajıyla bekleyelim." />
      <section className="py-20">
        <Wrap>
          {d.events.length ? (
            <Stagger className="grid gap-5 lg:grid-cols-2">{d.events.map((e) => <Item key={e.id} className="h-full"><div className="h-full rounded-3xl border-[1.5px] border-line"><EventCard e={e} /></div></Item>)}</Stagger>
          ) : (
            <div className="flex flex-col items-center gap-5 rounded-[28px] bg-paper px-6 py-20 text-center">
              <span className="flex size-16 items-center justify-center rounded-2xl bg-white text-brand"><CalendarHeart size={30} aria-hidden="true" /></span>
              <h2 className="display text-[28px]">Takvim hazırlanıyor.</h2>
              <p className="max-w-[460px] text-[16px] text-muted">Yeni etkinlikler eklendiğinde burada görünecek. Haber almak için WhatsApp&apos;tan yazabilirsin.</p>
              <Btn href={waLink(d.site.whatsapp, "Merhaba, Pusula etkinliklerinden haberdar olmak istiyorum.")} external>Etkinliklerden haberim olsun</Btn>
            </div>
          )}
        </Wrap>
      </section>
    </>
  );
}
