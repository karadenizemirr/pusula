import Link from "next/link";
import type { Site } from "@/lib/data";
import { telLink, waLink } from "@/lib/format";

export function Footer({ site }: { site?: Site }) {
  const col = (t: string, items: [string, string, boolean?][]) => (
    <div className="flex min-w-[150px] flex-col gap-2.5">
      <div className="text-[12px] font-semibold text-ink">{t}</div>
      {items.map(([x, h, ext]) => ext ? <a key={x} href={h} target="_blank" rel="noreferrer" className="text-[12px] text-muted hover:text-ink hover:underline">{x}</a> : <Link key={x} href={h} className="text-[12px] text-muted hover:text-ink hover:underline">{x}</Link>)}
    </div>
  );
  const iletisim: [string, string, boolean?][] = [];
  if (site?.phone) iletisim.push([site.phone, telLink(site.phone)]);
  if (site?.whatsapp) iletisim.push(["WhatsApp", waLink(site.whatsapp), true]);
  if (site?.instagram) iletisim.push(["Instagram", `https://instagram.com/${site.instagram.replace(/^@/, "")}`, true]);
  if (site?.address) iletisim.push([site.address, site.map_url || "/#iletisim", !!site.map_url]);
  return (
    <footer className="bg-paper">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-8 px-5 pb-8 sm:px-8"><div className="border-t border-line" />
        <p className="border-b border-line pb-5 text-[12px] leading-relaxed text-subtle">Fiyatlara KDV dahildir. Pusula bir çalışma alanıdır; ders ya da özel öğretim hizmeti verilmez. Mekân görselleri açılış öncesi tasarım canlandırmasıdır.</p>
        <div className="flex flex-wrap gap-x-12 gap-y-8">
          {col("Pusula", [["Salon", "/#alanlar"], ["Fiyatlar", "/#fiyatlar"], ["Masa rezervasyonu", "/rezervasyon"], ["Menü", "/menu"]])}
          {col("Topluluk", [["Kapsül odalar", "/odalar"], ["Deneme Kulübü", "/deneme-kulubu"], ["Deneme takvimi", "/deneme-takvimi"], ["Dijital paketler", "/dijital-paketler"], ["Etkinlikler", "/etkinlikler"], ["Duyurular", "/etkinlikler#duyurular"], ["Blog", "/blog"], ["Sık sorulanlar", "/#sss"]])}
          {iletisim.length > 0 && col("İletişim", iletisim)}
          {col("Yasal", [["KVKK aydınlatma metni", "/kvkk"], ["Çerez politikası", "/cerez"]])}
        </div>
        <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-5 text-[12px] text-subtle">
          <span>Telif hakkı © {new Date().getFullYear()} Pusula Kütüphane &amp; Kafe · <span className="num text-[11px]">41°07′K 42°42′D</span> Ardahan</span>
          {site && <span>Hafta içi {site.hours_weekday} · Hafta sonu {site.hours_weekend}</span>}
        </div>
      </div>
    </footer>
  );
}
