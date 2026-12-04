import type { Metadata } from "next";
import { getSite, rpc } from "@/lib/data";
import type { SeatMap } from "@/app/actions";
import { PageHero } from "@/components/page-hero";
import { Wrap } from "@/components/ui";
import { Reservation } from "@/components/reservation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Masa rezervasyonu", description: "Pusula'da masanı önceden ayır: günü ve geliş saatini seç, haritadan masanı işaretle. Ücretsiz, ad ve telefon yeterli.", alternates: { canonical: "/rezervasyon" } };

export default async function Page() {
  const [d, map] = await Promise.all([getSite(), rpc<SeatMap>("site_seat_map", { p_date: null }, false).catch(() => null)]);
  return (
    <>
      <PageHero eyebrow="Masa rezervasyonu" title={<>Masan <span className="band">seni beklesin.</span></>} lead="Günü ve geliş saatini seç, haritadan masanı işaretle. Ad ve telefon yeterli; ücret kasada, üyelerden ayrıca alınmaz." />
      <section className="py-14 sm:py-20">
        <Wrap>{map ? <Reservation initial={map} whatsapp={d.site.whatsapp} /> : <p className="text-muted">Rezervasyon sistemine şu an ulaşılamıyor. Lütfen biraz sonra tekrar dene.</p>}</Wrap>
      </section>
    </>
  );
}
