import type { Metadata } from "next";
import { Check } from "lucide-react";
import { getSite } from "@/lib/data";
import { tl, waLink } from "@/lib/format";
import { ReportCard } from "@/components/report-card";
import { Item, Reveal, Stagger } from "@/components/reveal";
import { Btn, SectionHead, Wrap } from "@/components/ui";

export const revalidate = 300;
export const metadata: Metadata = { title: "Deneme Kulübü", description: "Gerçek sınav saatinde, gözetmenli salonda YKS ve LGS denemesi. 48 saatte analiz karnesi.", alternates: { canonical: "/deneme-kulubu" } };

export default async function DenemeKulubu() {
  const d = await getSite();
  const s = d.site;
  const dn = s.deneme ?? {};
  const club = d.packages.filter((p) => ["club", "combo"].includes(p.kind));
  const kayit = s.deneme_url || "/#onkayit";
  const ext = !!s.deneme_url;
  const flow = [["08.30", "Salon sınav düzenine alınır", "Masa numaraları ve oturma planı asılır."], ["−30 dk", "Yoklama", "Kapıda QR okutulur, telefonlar teslim kutusuna, kitapçık ve optik dağıtılır."], ["Sınav", "Gerçek kurallar", "Gözetmenli salon; ilk 75 dakika çıkış yok."], ["+48 saat", "Analiz karnesi", "Net, konu bazlı yanlışlar ve Ardahan içi sıralama WhatsApp'tan gelir."]];
  const weeks = [["1. hafta", "TYT", "LGS deneme"], ["2. hafta", "TYT + AYT", "LGS deneme"], ["3. hafta", "TYT", "LGS deneme"], ["4. hafta", "TYT + AYT", "LGS deneme"]];
  return (
    <>
      <section className="grain relative overflow-hidden bg-night text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -left-40 bottom-0 size-[480px] rounded-full bg-brand/25 blur-3xl" />
        <Wrap className="relative grid items-center gap-14 pb-24 pt-16 lg:grid-cols-[1.15fr_1fr] lg:pt-24">
          <Reveal className="flex flex-col gap-7">
            <div className="flex items-center gap-2.5 text-[13px] font-bold tracking-[.16em] text-accent"><span aria-hidden="true" className="h-[2px] w-6 rounded-full bg-accent" />DENEME KULÜBÜ</div>
            <h1 className="display text-[46px] leading-[1.04] sm:text-[68px]">Sınavdan önce<br /><span className="band text-night">sınavı yaşa.</span></h1>
            <p className="max-w-[540px] text-[18px] leading-relaxed text-white/75 sm:text-[19px]">Gerçek sınav saatinde, gözetmenli salonda, ayda 4 deneme. Sonucun 48 saat içinde sende ve velinde.</p>
            <div className="flex flex-wrap gap-3"><Btn href={kayit} external={ext} kind="yellow" big arrow>Kulübe kayıt ol</Btn><Btn href={waLink(s.whatsapp, "Merhaba, deneme kulübü hakkında bilgi almak istiyorum.")} external kind="light" big>Bilgi al</Btn></div>
          </Reveal>
          <ReportCard />
        </Wrap>
      </section>

      <section className="py-24">
        <Wrap className="flex flex-col gap-10">
          <Reveal><SectionHead eyebrow="TAKVİM" title="Ayda 4 deneme." lead={`YKS için her pazar TYT${dn.tyt ? ` (${dn.tyt})` : ""}, ayın iki pazarı ek olarak AYT. LGS için her cumartesi${dn.lgs ? ` (${dn.lgs})` : ""}. Örnek aylık takvim:`} /></Reveal>
          <Reveal className="overflow-x-auto rounded-3xl border-[1.5px] border-line">
            <table className="w-full min-w-[540px] border-collapse text-[16px]">
              <thead><tr className="bg-paper text-left text-[12.5px] tracking-[.1em] text-muted"><th scope="col" className="px-5 py-4">HAFTA</th><th scope="col" className="px-5 py-4">YKS · PAZAR {dn.tyt ?? "10.15"}</th><th scope="col" className="px-5 py-4">LGS · CUMARTESİ {dn.lgs ?? "10.00"}</th></tr></thead>
              <tbody>{weeks.map(([a, b, c]) => <tr key={a} className="border-t border-line"><td className="px-5 py-4 font-semibold">{a}</td><td className="px-5 py-4">{b}</td><td className="px-5 py-4">{c}</td></tr>)}</tbody>
            </table>
          </Reveal>
        </Wrap>
      </section>

      <section className="bg-paper py-24">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="DENEME GÜNÜ" title="Gerçek sınavın provası." /></Reveal>
          <Stagger className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4" gap={0.12}>
            {flow.map(([a, b, c], i) => <Item key={a}><div className={`flex flex-col gap-3 border-t-[3px] pt-5 ${i < 3 ? "border-brand" : "border-accent"}`}><span className="display text-[24px] text-brand">{a}</span><strong className="text-[17px]">{b}</strong><span className="text-[15px] leading-relaxed text-muted">{c}</span></div></Item>)}
          </Stagger>
        </Wrap>
      </section>

      <section className="py-24">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="PAKETLER" title="Aylık satış yok." lead="Ya sezonluk kulübe yazıl ya da her denemeye tek tek gir. Tek denemede net ve sıralama; karne ve gelişim grafiği sezonluk üyelere." /></Reveal>
          <Stagger className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {dn.single_price != null && <Item className="h-full"><Plan name="Tek deneme" price={tl(dn.single_price)} sub={dn.note ?? "Cuma 20.00'ye kadar kayıt"} items={["Gözetmenli salonda gerçek sınav", "Net sonucu", "Ardahan içi sıralama"]} href={kayit} ext={ext} /></Item>}
            {club.map((p) => <Item key={p.code} className="h-full"><Plan name={p.name} price={tl(p.price)} sub={p.blurb ?? (p.kind === "club" ? "Eylül–Haziran" : "Yıllık giriş + kulüp")} items={p.features.length ? p.features : p.kind === "club" ? ["Ayda 4 deneme", "Her denemede analiz karnesi", "Gelişim grafiği", "Denemelerde öncelikli yer"] : ["Yıllık sınırsız giriş", "Sezonluk deneme kulübü"]} hi={p.kind === "club"} href={kayit} ext={ext} /></Item>)}
          </Stagger>
        </Wrap>
      </section>

      <section className="pb-24">
        <Wrap className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <Reveal><SectionHead eyebrow="KURALLAR" title="Bilmen gerekenler." /></Reveal>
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
    <article className={`flex h-full flex-col gap-5 rounded-[28px] p-8 transition-transform duration-300 hover:-translate-y-1.5 ${hi ? "bg-brand text-white shadow-[0_30px_70px_-25px_rgba(47,91,255,.75)]" : "border-[1.5px] border-line bg-white"}`}>
      <h3 className="text-[20px] font-bold">{name}</h3>
      <div><div className="display text-[42px] leading-[1.05]">{price}</div><div className={`mt-1.5 text-[14.5px] font-semibold ${hi ? "text-accent" : "text-brand"}`}>{sub}</div></div>
      <ul className="flex flex-col gap-2.5">{items.map((x) => <li key={x} className="flex gap-2.5 text-[15px]"><Check size={19} strokeWidth={2.6} className={`mt-px shrink-0 ${hi ? "text-accent" : "text-brand"}`} aria-hidden="true" />{x}</li>)}</ul>
      <div className="mt-auto"><Btn href={href} external={ext} kind={hi ? "yellow" : "ghost"} className="w-full">Kayıt ol</Btn></div>
    </article>
  );
}
