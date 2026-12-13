import type { Metadata } from "next";
import { getExams, getSite } from "@/lib/data";
import { examTitle, endTime } from "@/lib/exams";
import { PageHero } from "@/components/page-hero";
import { ExamCalendar } from "@/components/exam-calendar";
import { Reveal } from "@/components/reveal";
import { Btn, Wrap } from "@/components/ui";
import { waLink } from "@/lib/format";

export const revalidate = 300;
export const metadata: Metadata = { title: "Deneme takvimi", description: "Pusula'da TYT, AYT, LGS, KPSS ve ara sınıf denemeleri: tarih, saat, yayın ve online kayıt.", alternates: { canonical: "/deneme-takvimi" } };

const todayTR = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());

export default async function DenemeTakvimi() {
  const [exams, d] = await Promise.all([getExams(), getSite()]);
  const today = todayTR();
  const ld = exams.filter((e) => e.date >= today && e.status === "planned").slice(0, 20).map((e) => ({
    "@context": "https://schema.org", "@type": "Event", name: examTitle({ title: e.title, exam_type: e.type, publisher: e.publisher?.name }),
    startDate: `${e.date}T${e.time.slice(0, 5)}:00+03:00`, endDate: `${e.date}T${endTime(e.time.slice(0, 5), e.duration)}:00+03:00`,
    eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: "Pusula Kütüphane & Kafe", address: d.site.address || "Ardahan" },
    organizer: { "@type": "Organization", name: "Pusula Kütüphane & Kafe" },
    offers: { "@type": "Offer", price: e.fee ?? 0, priceCurrency: "TRY", availability: e.open ? "https://schema.org/InStock" : "https://schema.org/SoldOut" },
  }));
  return (
    <>
      <PageHero eyebrow="Deneme takvimi" title={<>Her hafta bir <span className="text-brand">prova.</span></>} lead="TYT, AYT, LGS, KPSS ve ara sınıf denemeleri; gerçek sınav saatinde, gözetmenli salonda. Sınavını ve sınıfını seç, yerini ayır." />
      <section className="pb-28">
        <Wrap><ExamCalendar exams={exams} today={today} /></Wrap>
      </section>
      <section className="bg-paper py-20">
        <Wrap className="flex flex-col items-center gap-5 text-center">
          <Reveal><h2 className="display text-[32px] leading-tight sm:text-[44px]">Her denemeye ayrı ayrı yazılmak istemiyor musun?</h2></Reveal>
          <Reveal><p className="max-w-[560px] text-[18px] text-muted">Sezonluk Deneme Kulübü&apos;nde ayda 4 deneme, analiz karnesi ve gelişim grafiği bir arada.</p></Reveal>
          <Reveal className="flex flex-wrap justify-center gap-3"><Btn href="/deneme-kulubu" big>Deneme Kulübü</Btn>{d.site.whatsapp && <Btn href={waLink(d.site.whatsapp, "Merhaba, deneme takvimi hakkında bilgi almak istiyorum.")} external kind="ghost" big>WhatsApp&apos;tan sor</Btn>}</Reveal>
        </Wrap>
      </section>
      {ld.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />}
    </>
  );
}
