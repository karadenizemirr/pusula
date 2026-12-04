import Link from "next/link";
import type { Site } from "@/lib/data";
import { telLink, waLink } from "@/lib/format";
import { Logo } from "./logo";

export function Footer({ site }: { site?: Site }) {
  const col = (t: string, items: [string, string, boolean?][]) => (
    <div className="flex min-w-[160px] flex-col gap-3">
      <div className="text-[12.5px] font-bold tracking-[.16em] text-accent">{t}</div>
      {items.map(([x, h, ext]) => ext ? <a key={x} href={h} target="_blank" rel="noreferrer" className="text-[15px] text-white/75 transition-colors hover:text-white">{x}</a> : <Link key={x} href={h} className="text-[15px] text-white/75 transition-colors hover:text-white">{x}</Link>)}
    </div>
  );
  const iletisim: [string, string, boolean?][] = [];
  if (site?.phone) iletisim.push([site.phone, telLink(site.phone)]);
  if (site?.whatsapp) iletisim.push(["WhatsApp", waLink(site.whatsapp), true]);
  if (site?.instagram) iletisim.push(["Instagram", `https://instagram.com/${site.instagram.replace(/^@/, "")}`, true]);
  if (site?.address) iletisim.push([site.address, site.map_url || "/#iletisim", !!site.map_url]);
  return (
    <footer className="grain overflow-hidden bg-night text-white">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12 px-5 pb-9 pt-20 sm:px-8">
        <div className="flex flex-wrap justify-between gap-10">
          <div className="flex max-w-[340px] flex-col gap-5">
            <Logo light className="h-7 self-start" />
            <span className="text-[11px] font-semibold tracking-[.32em] text-white/70">KÜTÜPHANE &amp; KAFE</span>
            <p className="text-[15px] leading-relaxed text-white/70">Odaklanmak için bir yer, ilerlemek için bir düzen. Ardahan&apos;da sessiz salon, kahve barı ve deneme kulübü.</p>
          </div>
          <div className="flex flex-wrap gap-10">
            {col("SAYFALAR", [["Alanlar", "/#alanlar"], ["Fiyatlar", "/#fiyatlar"], ["Rezervasyon", "/rezervasyon"], ["Deneme Kulübü", "/deneme-kulubu"], ["Etkinlikler", "/etkinlikler"], ["Menü", "/menu"], ["Duyurular", "/duyurular"]])}
            {iletisim.length > 0 && col("İLETİŞİM", iletisim)}
            {col("YASAL", [["KVKK aydınlatma metni", "/kvkk"], ["Çerez politikası", "/cerez"]])}
          </div>
        </div>
        <div aria-hidden="true" className="display select-none text-[13vw] leading-[.85] text-white/[0.04] sm:text-[160px]">HEDEFİNE YOL AL</div>
        <div className="flex flex-wrap justify-between gap-3 border-t border-white/10 pt-6 text-[14px] text-white/55">
          <span>© {new Date().getFullYear()} Pusula Kütüphane &amp; Kafe</span>
          {site && <span>Hafta içi {site.hours_weekday} · Hafta sonu {site.hours_weekend}</span>}
        </div>
      </div>
    </footer>
  );
}
