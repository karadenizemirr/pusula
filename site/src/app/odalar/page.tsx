import type { Metadata } from "next";
import { BookOpenCheck, DoorClosed, Lamp, PenLine, Plug, Users, Volume1, Wind } from "lucide-react";
import { getRooms, getSite } from "@/lib/data";
import { PageHero } from "@/components/page-hero";
import { Item, Reveal, Stagger } from "@/components/reveal";
import { Btn, SectionHead, Wrap } from "@/components/ui";
import { RoomBooking, RoomLookupBox } from "@/components/rooms";
import { waLink } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kapsül odalar", description: "Pusula'da kapısı kapanan 15 m² kapsül çalışma odaları: 1–2 kişilik, saatlik kiralama, üyelere indirim. Online oda ayır.", alternates: { canonical: "/odalar" } };

function CapsulePlan() {
  // 270 × 525 cm iç ölçü, 1 cm = 1 birim
  return (
    <svg viewBox="-30 -30 590 340" role="img" aria-label="Kapsül odanın üstten görünüşü: arka duvarda 2 kişilik masa, yan duvarda yazı tahtası, girişte okuma koltuğu" className="h-auto w-full">
      <rect x="0" y="0" width="525" height="270" rx="4" fill="#EEF2FF" stroke="#17181C" strokeWidth="6" />
      <rect x="-3" y="20" width="6" height="230" fill="#2F5BFF" />
      <rect x="-8" y="160" width="16" height="90" fill="#fff" /><path d="M 0 160 A 90 90 0 0 1 90 250" fill="none" stroke="#17181C" strokeWidth="2" strokeDasharray="5 4" />
      <rect x="450" y="45" width="70" height="180" rx="3" fill="#E2C9A0" stroke="#B08A55" />
      <circle cx="420" cy="90" r="22" fill="#17181C" /><circle cx="420" cy="180" r="22" fill="#17181C" />
      <rect x="505" y="60" width="12" height="12" fill="#17181C" /><rect x="505" y="198" width="12" height="12" fill="#17181C" />
      <rect x="160" y="3" width="150" height="7" fill="#fff" stroke="#9AA3B5" />
      <rect x="320" y="3" width="110" height="6" fill="#2F5BFF" />
      <rect x="40" y="10" width="70" height="70" rx="12" fill="#45474F" /><circle cx="130" cy="45" r="20" fill="#E2C9A0" />
      <rect x="120" y="255" width="200" height="12" fill="#E2C9A0" />
      <g fontFamily="inherit" fontSize="15" fill="#64625D" textAnchor="middle">
        <text x="410" y="140">2 kişilik masa · lamba · priz</text>
        <text x="235" y="30">yazı tahtası</text>
        <text x="80" y="105">okuma köşesi</text>
        <text x="220" y="245">kitap rafı + askı</text>
        <text x="-15" y="140" transform="rotate(-90 -15 140)">cam ön yüz · kapı</text>
      </g>
      <g fontSize="14" fill="#C2410C" textAnchor="middle"><text x="262" y="300">5,25 m</text><text x="555" y="140" transform="rotate(90 555 140)">2,70 m</text></g>
    </svg>
  );
}

export default async function Odalar() {
  const [rooms, d] = await Promise.all([getRooms(null), getSite()]);
  const inside = [
    { I: DoorClosed, t: "Kapısı kapanır", x: "Cam ön yüz, buzlu bant ve kendiliğinden kapanan kapı. Dışarısı görünür, ses gelmez." },
    { I: Users, t: "1–2 kişi", x: "Tek başına ya da çalışma arkadaşınla. Masa iki kişilik, sandalyeler ergonomik." },
    { I: PenLine, t: "Yazı tahtası", x: "Formülleri, şemaları, planını duvara yaz; kalem kasada." },
    { I: Lamp, t: "Ayarlı ışık", x: "Tavan ışığı ve iki masa lambası; gece de göz yormaz." },
    { I: Plug, t: "Priz ve USB", x: "Masada iki kişilik priz ve hızlı şarj; hızlı Wi-Fi." },
    { I: Wind, t: "Temiz hava", x: "Her odada taze hava menfezi; kapı kapalıyken bile havasız kalmaz." },
  ];
  return (
    <>
      <PageHero eyebrow="Kapsül odalar" title={<>Kapısı kapanan <span className="band">kendi odan.</span></>} lead="15 metrekare, iki kişilik masa, yazı tahtası ve tam sessizlik. Saatlik kirala; üyeysen indirimli." />
      <section className="pb-24">
        <Wrap className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <Reveal className="rounded-[28px] bg-paper p-5 sm:p-8"><CapsulePlan /><p className="mt-3 text-center text-[13px] text-subtle">Kapsül odanın üstten görünüşü (iç ölçü yaklaşık 2,70 × 5,25 m)</p></Reveal>
          <Stagger className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
            {inside.map((w) => <Item key={w.t}><div className="flex flex-col gap-2"><w.I size={24} className="text-brand" aria-hidden="true" /><strong className="text-[17px]">{w.t}</strong><span className="text-[15px] leading-relaxed text-muted">{w.x}</span></div></Item>)}
          </Stagger>
        </Wrap>
      </section>
      <section id="ayir" className="scroll-mt-24 bg-white pb-24">
        <Wrap className="flex flex-col gap-10">
          <Reveal><SectionHead eyebrow="Oda ayır" title="Odanı seç, saatini ayır." lead="Üç kapsül oda, her biri 1–2 kişilik. Rezervasyon ücretsiz; ödeme gelişte kasada." /></Reveal>
          {rooms ? <RoomBooking initial={rooms} /> : <p className="text-muted">Oda listesine şu an ulaşılamıyor. Lütfen biraz sonra tekrar dene.</p>}
          <RoomLookupBox />
        </Wrap>
      </section>
      <section className="bg-paper py-24">
        <Wrap className="grid gap-12 lg:grid-cols-2">
          <Reveal className="flex flex-col gap-5">
            <SectionHead eyebrow="Kurallar" title="Odanın da kuralı var." />
            <ul className="flex flex-col gap-3 text-[16px]">
              {[[Volume1, "Kapı kapalıyken alçak ses serbest; telefon görüşmesi kısa olsun."], [Users, "Kapsülde en çok 2 kişi bulunur; misafir getirmek için rezervasyonda kişi sayısını yaz."], [BookOpenCheck, "Odalar yalnızca kendi çalışman içindir; odada ücretli ders, özel ders ya da eğitim verilmez."], [Wind, "Yemek yok; kapaklı içecek serbest. Çıkarken masayı topla."], [DoorClosed, "Rezervasyon saatinden 15 dakika geç kalırsan oda başkasına açılabilir."]].map(([I, t]) => {
                const Icon = I as typeof Volume1;
                return <li key={t as string} className="flex gap-3"><Icon size={20} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" /><span>{t as string}</span></li>;
              })}
            </ul>
          </Reveal>
          <Reveal className="flex flex-col gap-5">
            <SectionHead eyebrow="Sık sorulanlar" title="Aklına takılanlar." />
            <dl className="flex flex-col gap-5 text-[16px]">
              {[["Üye olmadan kiralayabilir miyim?", "Evet. Üye olmayanlar saatlik tam fiyattan kiralar; üyelere indirimli fiyat telefon numarasıyla otomatik uygulanır."],
                ["Ödemeyi nasıl yapıyorum?", "Rezervasyon ücretsiz; ödeme gelişte kasada kartla ya da nakit alınır."],
                ["4 saatten uzun kalabilir miyim?", "Online en çok 4 saat ayırabilirsin. Oda boşsa kasada süreyi uzatırız."],
                ["Kapsülü sınav haftası için toplu ayırabilir miyim?", "Kasaya ya da WhatsApp'a yaz; boş saatlere göre birlikte planlayalım."]].map(([q, a]) => (
                <div key={q} className="flex flex-col gap-1 border-t border-line pt-4"><dt className="font-semibold">{q}</dt><dd className="text-muted">{a}</dd></div>
              ))}
            </dl>
            {d.site.whatsapp && <Btn href={waLink(d.site.whatsapp, "Merhaba, kapsül odalar hakkında bilgi almak istiyorum.")} external kind="ghost">WhatsApp&apos;tan sor</Btn>}
          </Reveal>
        </Wrap>
      </section>
    </>
  );
}
