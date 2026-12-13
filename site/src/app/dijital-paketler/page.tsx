import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookOpenCheck, Coffee, MessageCircle, Wifi } from "lucide-react";
import { getDigital, getSite } from "@/lib/data";
import { PageHero } from "@/components/page-hero";
import { DigitalGrid } from "@/components/digital";
import { Item, Reveal, Stagger } from "@/components/reveal";
import { Btn, SectionHead, Wrap } from "@/components/ui";
import { waLink } from "@/lib/format";

export const revalidate = 300;
export const metadata: Metadata = { title: "Dijital paketler", description: "ÜçDörtBeş All Star ve Kunduz paketleri Pusula'da: kurum fiyatı, kitap teslimi ve masanda çalışma desteği.", alternates: { canonical: "/dijital-paketler" } };

export default async function DijitalPaketler() {
  const [items, d] = await Promise.all([getDigital(), getSite()]);
  if (!items.length) notFound();
  const why = [
    { I: BookOpenCheck, t: "Kurum fiyatı", x: "Paketleri Pusula üzerinden aldığında kuruma özel fiyat ve taksit seçenekleri." },
    { I: Coffee, t: "Kitaplar burada", x: "Basılı kitap ve kitapçıklar Pusula'ya gelir; masandan kalkmadan teslim alırsın." },
    { I: Wifi, t: "Çalışacak yer hazır", x: "Hızlı Wi-Fi, priz ve sessiz salon: videoyu izle, soruyu çöz, aynı masada." },
    { I: MessageCircle, t: "Kurulumda yardım", x: "Hesabını açarken ve uygulamayı kurarken ekip yanında." },
  ];
  return (
    <>
      <PageHero eyebrow="Dijital paketler" title={<>Masan burada,<br /><span className="text-brand">dersin cebinde.</span></>} lead="Türkiye'nin sevilen dijital eğitim platformlarını Pusula'dan al; videoyu, soru çözümünü ve koçluğu sessiz salonda kullan." />
      <section className="pb-24"><Wrap><DigitalGrid items={items} /></Wrap></section>
      <section className="bg-paper py-24">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="Neden Pusula'dan" title="Aynı paket, daha kolay." /></Reveal>
          <Stagger className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {why.map((w) => <Item key={w.t}><div className="flex flex-col gap-3 border-t border-line pt-5"><w.I size={24} className="text-brand" aria-hidden="true" /><strong className="text-[17px]">{w.t}</strong><span className="text-[15px] leading-relaxed text-muted">{w.x}</span></div></Item>)}
          </Stagger>
          {d.site.whatsapp && <Reveal><Btn href={waLink(d.site.whatsapp, "Merhaba, dijital paketler hakkında bilgi almak istiyorum.")} external big>WhatsApp&apos;tan sor</Btn></Reveal>}
        </Wrap>
      </section>
      <p className="mx-auto max-w-[1120px] px-5 py-6 text-[12px] text-subtle sm:px-8">{items.map((i) => i.name).join(" ve ")} adları ve logoları ilgili firmaların tescilli markalarıdır. Pusula bu ürünlerin satış noktasıdır; içerik ve hizmet ürünü sağlayan firmaya aittir.</p>
    </>
  );
}
