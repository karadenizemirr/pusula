import type { Metadata } from "next";
import { Check } from "lucide-react";
import { getExams, getSite } from "@/lib/data";
import { UpcomingExams } from "@/components/exam-calendar";
import { tl, waLink } from "@/lib/format";
import { ReportCard } from "@/components/report-card";
import { Item, Reveal, Stagger } from "@/components/reveal";
import { Btn, More, SectionHead, Wrap } from "@/components/ui";

export const revalidate = 300;
export const metadata: Metadata = { title: "Deneme Kulübü", description: "Gerçek sınav saatinde, gözetmenli salonda YKS ve LGS denemesi. 48 saatte analiz karnesi.", alternates: { canonical: "/deneme-kulubu" } };

export default async function DenemeKulubu() {
  const [d, exams] = await Promise.all([getSite(), getExams()]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  const next = exams.filter((e) => e.date >= today && e.status === "planned").slice(0, 6);
  const s = d.site;
  const dn = s.deneme ?? {};
  const club = d.packages.filter((p) => ["club", "combo"].includes(p.kind));
  const kayit = s.deneme_url || "/#onkayit";
  const ext = !!s.deneme_url;
  const flow = [["08.30", "Salon sınav düzenine alınır", "Masa numaraları ve oturma planı asılır."], ["−30 dk", "Yoklama", "Kapıda QR okutulur, telefonlar teslim kutusuna, kitapçık ve optik dağıtılır."], ["Sınav", "Gerçek kurallar", "Gözetmenli salon; ilk 75 dakika çıkış yok."], ["+48 saat", "Analiz karnesi", "Net, konu bazlı yanlışlar ve Ardahan içi sıralama WhatsApp'tan gelir."]];
  const weeks = [["1. hafta", "TYT", "LGS deneme"], ["2. hafta", "TYT + AYT", "LGS deneme"], ["3. hafta", "TYT", "LGS deneme"], ["4. hafta", "TYT + AYT", "LGS deneme"]];
  return (
    <>
      <section className="relative overflow-hidden bg-night text-white">
        <Wrap className="relative grid items-center gap-14 pb-24 pt-16 lg:grid-cols-[1.15fr_1fr] lg:pt-24">
          <Reveal className="flex flex-col gap-7">
            <div className="text-[17px] font-semibold text-white/60">Deneme Kulübü</div>
            <h1 className="display text-[48px] leading-[1.04] sm:text-[72px]">Sınavdan önce<br /><span className="text-accent">sınavı yaşa.</span></h1>
            <p className="max-w-[540px] text-[19px] leading-[1.45] text-white/65 sm:text-[21px]">Gerçek sınav saatinde, gözetmenli salonda, ayda 4 deneme. Sonucun 48 saat içinde sende ve velinde.</p>
            <div className="flex flex-wrap gap-3"><Btn href={kayit} external={ext} kind="yellow" big>Kulübe kayıt ol</Btn><Btn href={waLink(s.whatsapp, "Merhaba, deneme kulübü hakkında bilgi almak istiyorum.")} external kind="light" big>Bilgi al</Btn></div>
          </Reveal>
          <ReportCard />
        </Wrap>
      </section>

      <section className="py-24">
        <Wrap className="flex flex-col gap-10">
          {next.length > 0 ? (<>
            <Reveal className="flex flex-wrap items-end justify-between gap-6"><SectionHead eyebrow="Takvim" title="Yaklaşan denemeler." lead="Yayın, tarih ve sınıf bilgisiyle; kartı seç, yerini ayır." /><More href="/deneme-takvimi">Tüm takvim</More></Reveal>
            <Reveal><UpcomingExams exams={next} /></Reveal>
          </>) : (<>
          <Reveal><SectionHead eyebrow="Takvim" title="Ayda 4 deneme." lead={`YKS için her pazar TYT${dn.tyt ? ` (${dn.tyt})` : ""}, ayın iki pazarı ek olarak AYT. LGS için her cumartesi${dn.lgs ? ` (${dn.lgs})` : ""}. Örnek aylık takvim:`} /></Reveal>
          <Reveal className="overflow-x-auto rounded-[28px] bg-paper">
            <table className="w-full min-w-[540px] border-collapse text-[16px]">
              <thead><tr className="text-left text-[13px] font-semibold text-subtle"><th scope="col" className="px-5 py-4">HAFTA</th><th scope="col" className="px-5 py-4">YKS · PAZAR {dn.tyt ?? "10.15"}</th><th scope="col" className="px-5 py-4">LGS · CUMARTESİ {dn.lgs ?? "10.00"}</th></tr></thead>
              <tbody>{weeks.map(([a, b, c]) => <tr key={a} className="border-t border-line"><td className="px-5 py-4 font-semibold">{a}</td><td className="px-5 py-4">{b}</td><td className="px-5 py-4">{c}</td></tr>)}</tbody>
            </table>
          </Reveal>
          </>)}
        </Wrap>
      </section>

      <section className="bg-paper py-28">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="Deneme günü" title="Gerçek sınavın provası." /></Reveal>
          <Stagger className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4" gap={0.12}>
            {flow.map(([a, b, c], i) => <Item key={a}><div className={`flex flex-col gap-3 border-t border-line pt-5 ${i < 3 ? "" : ""}`}><span className="num text-[26px] text-brand">{a}</span><strong className="text-[17px]">{b}</strong><span className="text-[15px] leading-relaxed text-muted">{c}</span></div></Item>)}
          </Stagger>
        </Wrap>
      </section>

      <section className="py-24">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="Paketler" title="Aylık satış yok." lead="Ya sezonluk kulübe yazıl ya da her denemeye tek tek gir. Tek denemede net ve sıralama; karne ve gelişim grafiği sezonluk üyelere." /></Reveal>
          <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {dn.single_price != null && <Item className="h-full"><Plan name="Tek deneme" price={tl(dn.single_price)} sub={dn.note ?? "Cuma 20.00'ye kadar kayıt"} items={["Gözetmenli salonda gerçek sınav", "Net sonucu", "Ardahan içi sıralama"]} href={kayit} ext={ext} /></Item>}
            {club.map((p) => <Item key={p.code} className="h-full"><Plan name={p.name} price={tl(p.price)} sub={p.blurb ?? (p.kind === "club" ? "Eylül–Haziran" : "Yıllık giriş + kulüp")} items={p.features.length ? p.features : p.kind === "club" ? ["Ayda 4 deneme", "Her denemede analiz karnesi", "Gelişim grafiği", "Denemelerde öncelikli yer"] : ["Yıllık sınırsız giriş", "Sezonluk deneme kulübü"]} hi={p.kind === "club"} href={kayit} ext={ext} /></Item>)}
          </Stagger>
        </Wrap>
      </section>

      <section className="pb-24">
        <Wrap className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <Reveal><SectionHead eyebrow="Kurallar" title="Bilmen gerekenler." /></Reveal>
          <Stagger className="flex flex-col gap-4">
            {["Kaçırılan deneme telafi edilmez; kitapçık ve cevap anahtarı sana verilir.", "Kitapçıklar yayınevi denemeleridir; Pusula soru hazırlamaz.", "Kontenjan salon kapasitesi kadardır, öncelik sezonluk üyelerindedir.", "Sezonluk kulüp dondurulmaz. Deneme günü Odak Salonu sabah sınav salonu olur."].map((x) => <Item key={x}><div className="flex gap-3 text-[16px] leading-relaxed text-muted"><Check size={20} strokeWidth={2.6} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />{x}</div></Item>)}
          </Stagger>
        </Wrap>
      </section>
    </>
  );
}

function Plan({ name, price, sub, items, hi, href, ext }: { name: string; price: string; sub: string; items: string[]; hi?: boolean; href: string; ext: boolean }) {
  return (
    <article className={`flex h-full flex-col gap-5 rounded-[28px] p-8 transition-transform duration-300 ${hi ? "bg-white ring-2 ring-brand" : "bg-paper"}`}>
      <h3 className="text-[24px] font-semibold tracking-[-0.02em]">{name}</h3>
      <div><div className="display text-[44px] leading-[1.05]">{price}</div><div className="mt-1.5 text-[15px] text-muted">{sub}</div></div>
      <ul className="flex flex-col gap-2.5">{items.map((x) => <li key={x} className="flex gap-2.5 text-[15px]"><Check size={17} strokeWidth={2.4} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />{x}</li>)}</ul>
      <div className="mt-auto"><Btn href={href} external={ext} kind={hi ? "primary" : "ghost"} className="w-full">Kayıt ol</Btn></div>
    </article>
  );
}
